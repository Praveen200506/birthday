"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { birthdayConfig } from "@/data/birthdayConfig";
import { Sparkles, X, SlidersHorizontal } from "lucide-react";
import CompanionSprite from "./CompanionSprite";
import { useCompanionWardrobe } from "./CompanionWardrobe";
import { Shirt } from "lucide-react";
import type { PetState } from "@/lib/mascotAnimation";

type Point = { x: number; y: number };

const PET_WIDTH = 116;
const PET_HEIGHT = 164;
const EDGE_GAP = 8;
const WALK_SPEED = 70;
const RUN_SPEED = 155;
const ARRIVAL_DISTANCE = 5;
const CURSOR_RADIUS = 190;
const INACTIVITY_BEFORE_SLEEP = 90_000;

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

export default function RoamingMascot() {
  const wardrobe = useCompanionWardrobe();
  const wardrobeOpen = wardrobe?.open ?? false;
  const wardrobeOpenRef = useRef(wardrobeOpen);
  const [messageText, setMessageText] = useState<string | null>(null);
  const [messageIndex, setMessageIndex] = useState(0);
  const [hintPlacement, setHintPlacement] = useState({ left: 0, top: 0 });
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPlacement, setMenuPlacement] = useState({ left: 0, top: 0 });
  const [roamingPaused, setRoamingPaused] = useState(false);
  const introShownRef = useRef(false);
  const pathname = usePathname();
  const [petMotion, setPetMotion] = useState<{ state: PetState; version: number }>({ state: "idle", version: 0 });
  const petState = petMotion.state;
  const [facingLeft, setFacingLeft] = useState(false);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [cursorNear, setCursorNear] = useState(false);
  const [homeHeroVisible, setHomeHeroVisible] = useState(pathname === "/");

  const petRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef<Point>({ x: 0, y: 0 });
  const destinationRef = useRef<Point>({ x: 0, y: 0 });
  const cursorRef = useRef<Point | null>(null);
  const stateRef = useRef<PetState>("idle");
  const facingLeftRef = useRef(false);
  const dragOffsetRef = useRef<Point>({ x: 0, y: 0 });
  const pointerStartRef = useRef<Point | null>(null);
  const didDragRef = useRef(false);
  const lastFrameRef = useRef(0);
  const stateDeadlineRef = useRef(0);
  const nextDecisionRef = useRef(0);
  const lastActivityRef = useRef(0);
  const lastCursorReactionRef = useRef(0);
  const followDeadlineRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const pointerOverRef = useRef(false);
  const menuOpenRef = useRef(false);
  const hintOpenRef = useRef(false);
  const travellingRef = useRef(false);
  const roamingPausedRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const mascot = birthdayConfig.mascot;
  const pageHints = pathname.startsWith("/memories")
    ? ["This is the Memories page. Browse the saved moments here.", "Tap a memory to open it, or use the upload option to add another photo.", "I will keep you company while you explore these memories."]
    : pathname.startsWith("/letter")
      ? ["We are on the Letter page. This is where the birthday message lives.", "Take your time reading the letter. It was made for this celebration.", "Use the navigation whenever you want to visit another page."]
      : pathname.startsWith("/surprise")
        ? ["Welcome to the Surprise page! Follow the instructions here to reveal the surprise.", "Make a wish before you finish the candle activity.", "Tap the candles on this page to continue."]
        : pathname.startsWith("/blog")
          ? ["This is the Blog page. You can browse the posts shared here.", "Open a post to read the full story.", "Use the write option if you have access to create a post."]
          : pathname === "/"
            ? ["We are on the Home page. Start with the birthday highlights and photos.", "Use the navigation to visit Memories, Letter, Surprise, or Blog.", "Scroll through this page to explore the birthday collection."]
            : ["I can help you explore this page. Check its headings and buttons for the available actions."];
  const introMessage = "Hi! I’m Nandhuuuu, your little website companion. Tap me for another hint, or use my action button to play.";

  const setState = useCallback((next: PetState, duration = 0) => {
    stateRef.current = next;
    setPetMotion((current) => ({ state: next, version: current.version + 1 }));
    stateDeadlineRef.current = duration > 0 ? performance.now() + duration : 0;
  }, []);

  useEffect(() => {
    roamingPausedRef.current = roamingPaused;
  }, [roamingPaused]);
  useEffect(() => { menuOpenRef.current = menuOpen; }, [menuOpen]);
  useEffect(() => { wardrobeOpenRef.current = wardrobeOpen; }, [wardrobeOpen]);
  useEffect(() => { hintOpenRef.current = messageText !== null; }, [messageText]);
  useEffect(() => { reducedMotionRef.current = Boolean(reducedMotion); }, [reducedMotion]);
  useEffect(() => {
    setMessageText(null);
    setMessageIndex(0);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/") return;
    const checkHero = () => {
      const hero = document.querySelector(".garden-hero");
      setHomeHeroVisible(window.innerWidth <= 900 && Boolean(hero && hero.getBoundingClientRect().bottom > 160));
    };
    checkHero();
    window.addEventListener("scroll", checkHero, { passive: true });
    window.addEventListener("resize", checkHero);
    return () => {
      window.removeEventListener("scroll", checkHero);
      window.removeEventListener("resize", checkHero);
    };
  }, [pathname]);


  const bounds = useCallback(() => {
    const width = petRef.current?.offsetWidth || PET_WIDTH;
    const height = petRef.current?.offsetHeight || PET_HEIGHT;
    const maxY = Math.max(EDGE_GAP, window.innerHeight - height - EDGE_GAP);
    const navigationBottom = document.querySelector(".site-nav")?.getBoundingClientRect().bottom ?? 0;
    return {
      maxX: Math.max(EDGE_GAP, window.innerWidth - width - EDGE_GAP),
      minY: Math.min(maxY, navigationBottom + EDGE_GAP),
      maxY,
    };
  }, []);

  const clampPoint = useCallback((point: Point): Point => {
    const limit = bounds();
    return {
      x: Math.min(Math.max(point.x, EDGE_GAP), limit.maxX),
      y: Math.min(Math.max(point.y, limit.minY), limit.maxY),
    };
  }, [bounds]);

  const renderPosition = useCallback(() => {
    if (!petRef.current) return;
    const { x, y } = positionRef.current;
    petRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, []);

  useLayoutEffect(() => {
    if (messageText === null) return;
    const placeHint = () => {
      if (!petRef.current || !hintRef.current) return;
      let pet = petRef.current.getBoundingClientRect();
      const hint = { width: hintRef.current.offsetWidth, height: hintRef.current.offsetHeight };
      const gap = 12;
      const requiredTop = Math.min(hint.height + gap * 2, window.innerHeight - pet.height - gap);
      if (pet.top < requiredTop) {
        positionRef.current = { ...positionRef.current, y: requiredTop };
        renderPosition();
        pet = petRef.current.getBoundingClientRect();
      }
      const left = Math.min(Math.max(pet.left + pet.width / 2 - hint.width / 2, gap), window.innerWidth - hint.width - gap);
      const preferredTop = pet.top - hint.height - gap;
      const top = Math.min(Math.max(preferredTop, gap), window.innerHeight - hint.height - gap);
      setHintPlacement({ left: left - pet.left, top: top - pet.top });
    };
    placeHint();
    window.addEventListener("resize", placeHint);
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setMessageText(null); };
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("resize", placeHint); window.removeEventListener("keydown", onKeyDown); };
  }, [messageText, renderPosition]);

  const chooseDestination = useCallback((near?: Point, running = false) => {
    const limit = bounds();
    const current = positionRef.current;
    let next: Point;
    if (near) {
      const angle = Math.random() * Math.PI * 2;
      const radius = randomBetween(54, 92);
      next = { x: near.x + Math.cos(angle) * radius, y: near.y + Math.sin(angle) * radius };
    } else {
      const spreadX = Math.min(340, Math.max(120, limit.maxX * 0.48));
      const spreadY = Math.min(240, Math.max(100, limit.maxY * 0.38));
      next = {
        x: current.x + randomBetween(-spreadX, spreadX),
        y: current.y + randomBetween(-spreadY, spreadY),
      };
    }
    destinationRef.current = clampPoint(next);
    if (!near && distance(current, destinationRef.current) < 70) {
      destinationRef.current = clampPoint({ x: current.x + (current.x > limit.maxX / 2 ? -160 : 160), y: current.y });
    }
    const dx = destinationRef.current.x - current.x;
    if (Math.abs(dx) > 2) {
      facingLeftRef.current = dx < 0;
      setFacingLeft(dx < 0);
    }
    setState(near ? "following" : running ? "running" : "walking");
    followDeadlineRef.current = near ? performance.now() + 5_000 : 0;
  }, [bounds, clampPoint, setState]);

  useEffect(() => {
    if (!mascot.enabled || pathname.startsWith("/letter")) return;

    lastActivityRef.current = Date.now();
    const initial = clampPoint({
      x: window.innerWidth - PET_WIDTH - 24,
      y: window.innerHeight * 0.48,
    });
    positionRef.current = initial;
    destinationRef.current = initial;
    renderPosition();
    setReady(true);

    const onResize = () => {
      positionRef.current = clampPoint(positionRef.current);
      destinationRef.current = clampPoint(destinationRef.current);
      renderPosition();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      cursorRef.current = { x: event.clientX, y: event.clientY };
      lastActivityRef.current = Date.now();
    };
    const onActivity = () => { lastActivityRef.current = Date.now(); };
    const onVisibility = () => {
      if (document.hidden) {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        lastFrameRef.current = 0;
      } else if (rafRef.current === null) {
        lastFrameRef.current = 0;
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    function tick(now: number) {
      if (document.hidden) {
        rafRef.current = null;
        return;
      }

      const previous = lastFrameRef.current || now;
      const dt = Math.min((now - previous) / 1000, 0.05);
      lastFrameRef.current = now;

      travellingRef.current = false;
      if (roamingPausedRef.current || pointerOverRef.current || menuOpenRef.current || hintOpenRef.current || wardrobeOpenRef.current || reducedMotionRef.current) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const currentState = stateRef.current;
      if (currentState === "idle") {
        const cursor = cursorRef.current;
        const petCenter = { x: positionRef.current.x + PET_WIDTH / 2, y: positionRef.current.y + PET_HEIGHT / 2 };
        const cursorDistance = cursor ? distance(petCenter, cursor) : Infinity;

        if (cursorDistance < CURSOR_RADIUS && now - lastCursorReactionRef.current > 2_500) {
          lastCursorReactionRef.current = now;
          setCursorNear(true);
          if (Math.random() < 0.28 && cursor) {
            chooseDestination({ x: cursor.x - PET_WIDTH / 2, y: cursor.y - PET_HEIGHT / 2 });
          } else {
            setState("curious", 2_200);
          }
        } else if (cursorDistance >= CURSOR_RADIUS) {
          setCursorNear(false);
        }
      }

      if (stateRef.current === "walking" || stateRef.current === "running" || stateRef.current === "following") {
        if (stateRef.current === "following" && cursorRef.current) {
          destinationRef.current = clampPoint({
            x: cursorRef.current.x - PET_WIDTH / 2,
            y: cursorRef.current.y - PET_HEIGHT / 2,
          });
        }
        const destination = destinationRef.current;
        const current = positionRef.current;
        const remaining = distance(current, destination);
        if (remaining <= ARRIVAL_DISTANCE || (stateRef.current === "following" && now > followDeadlineRef.current)) {
          if (remaining <= ARRIVAL_DISTANCE) positionRef.current = destination;
          renderPosition();
          setState("idle");
          nextDecisionRef.current = now + randomBetween(2_000, 5_500);
        } else {
          const speed = stateRef.current === "walking" ? WALK_SPEED : RUN_SPEED;
          const step = Math.min(remaining, speed * dt);
          travellingRef.current = true;
          if (Math.abs(destination.x - current.x) > 2 && facingLeftRef.current !== (destination.x < current.x)) {
            facingLeftRef.current = destination.x < current.x;
            setFacingLeft(facingLeftRef.current);
          }
          positionRef.current = clampPoint({
            x: current.x + ((destination.x - current.x) / remaining) * step,
            y: current.y + ((destination.y - current.y) / remaining) * step,
          });
          renderPosition();
        }
      }

      if (stateRef.current === "curious" && stateDeadlineRef.current && now >= stateDeadlineRef.current) {
        setState("idle");
        nextDecisionRef.current = now + randomBetween(1_800, 4_000);
      }

      if (stateRef.current === "jumping" && stateDeadlineRef.current && now >= stateDeadlineRef.current) {
        setState("idle");
        nextDecisionRef.current = now + 1_000;
      }

      if (stateRef.current === "sitting" && stateDeadlineRef.current && now >= stateDeadlineRef.current) {
        setState("rising", 850);
      }

      if (stateRef.current === "sleeping" && stateDeadlineRef.current && now >= stateDeadlineRef.current) {
        setState("waking", 1600);
      }

      if ((stateRef.current === "waking" || stateRef.current === "rising") && stateDeadlineRef.current && now >= stateDeadlineRef.current) {
        setState("idle");
        nextDecisionRef.current = now + 1500;
      }

      if (stateRef.current === "idle" && now >= nextDecisionRef.current) {
        if (Date.now() - lastActivityRef.current > INACTIVITY_BEFORE_SLEEP && Math.random() < 0.7) {
          setState("sleeping", randomBetween(8_000, 15_000));
        } else {
          const roll = Math.random();
          if (roll < 0.10) setState("sitting", randomBetween(3_500, 7_000));
          else if (roll < 0.16) setState("curious", randomBetween(1_500, 3_000));
          else if (roll < 0.23 && cursorRef.current) chooseDestination({
            x: cursorRef.current.x - PET_WIDTH / 2,
            y: cursorRef.current.y - PET_HEIGHT / 2,
          });
          else chooseDestination();
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    }

    const onResizeBound = () => onResize();
    window.addEventListener("resize", onResizeBound);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("keydown", onActivity);
    window.addEventListener("pointerdown", onActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    nextDecisionRef.current = performance.now() + 1_000;
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", onResizeBound);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("pointerdown", onActivity);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [mascot.enabled, pathname, clampPoint, chooseDestination, renderPosition, setState]);

  const moveDraggedPet = useCallback((clientX: number, clientY: number) => {
    positionRef.current = clampPoint({
      x: clientX - dragOffsetRef.current.x,
      y: clientY - dragOffsetRef.current.y,
    });
    renderPosition();
  }, [clampPoint, renderPosition]);

  useEffect(() => {
    if (!dragging) return;
    const move = (event: PointerEvent) => {
      if (!pointerStartRef.current) return;
      if (!didDragRef.current && distance(pointerStartRef.current, { x: event.clientX, y: event.clientY }) > 5) {
        didDragRef.current = true;
        setState("dragging");
      }
      if (didDragRef.current) moveDraggedPet(event.clientX, event.clientY);
    };
    const stop = () => {
      setDragging(false);
      if (didDragRef.current) {
        setState("idle");
        nextDecisionRef.current = performance.now() + randomBetween(900, 1_800);
      }
      pointerStartRef.current = null;
      document.body.style.userSelect = "";
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    document.body.style.userSelect = "none";
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      document.body.style.userSelect = "";
    };
  }, [dragging, moveDraggedPet, setState]);

  if (!mascot.enabled || pathname.startsWith("/letter")) return null;

  const showNextHint = () => {
    setMenuOpen(false);
    if (!introShownRef.current) {
      introShownRef.current = true;
      setMessageText(`${introMessage}\n\n${pageHints[0]}`);
      return;
    }
    setMessageText(pageHints[messageIndex % pageHints.length]);
    setMessageIndex((index) => (index + 1) % pageHints.length);
  };
  const togglePetMenu = () => {
    if (!menuOpen && petRef.current) {
      const rect = petRef.current.getBoundingClientRect();
      const menuWidth = 160;
      const menuHeight = Math.min(410, Math.max(100, window.innerHeight - 16));
      const gap = 8;
      const availableLeft = rect.left >= menuWidth + gap;
      const availableRight = window.innerWidth - rect.right >= menuWidth + gap;
      const left = availableLeft
        ? rect.left - menuWidth - gap
        : availableRight
          ? rect.right + gap
          : Math.min(Math.max(rect.right + gap, gap), window.innerWidth - menuWidth - gap);
      const top = Math.max(gap, Math.min(Math.max(rect.top + 16, gap), window.innerHeight - menuHeight - gap));
      setMenuPlacement({ left: left - rect.left, top: top - rect.top });
    }
    setMenuOpen((open) => !open);
  };
  const openPetMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    togglePetMenu();
  };
  const runPetAction = (action: "pause" | "follow" | "walk" | "run" | "sit" | "sleep" | "jump" | "wake") => {
    setMenuOpen(false);
    setMessageText(null);
    menuOpenRef.current = false;
    pointerOverRef.current = false;
    if (action === "pause") {
      const nextPaused = !roamingPaused;
      setRoamingPaused(nextPaused);
      setState(nextPaused ? "sitting" : "rising", nextPaused ? 0 : 850);
      return;
    }
    setRoamingPaused(false);
    if (action === "follow") {
      const cursor = cursorRef.current ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      chooseDestination({ x: cursor.x - PET_WIDTH / 2, y: cursor.y - PET_HEIGHT / 2 });
    }
    if (action === "walk") chooseDestination();
    if (action === "run") chooseDestination(undefined, true);
    if (action === "sit") setState("sitting", 8000);
    if (action === "sleep") setState("sleeping", 15000);
    if (action === "jump") setState("jumping", 850);
    if (action === "wake") {
      if (stateRef.current === "sleeping") setState("waking", 1600);
      else if (stateRef.current === "sitting") setState("rising", 850);
      else setState("idle");
    }
  };
  const startDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest("[data-pet-close], [data-pet-menu]")) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
    dragOffsetRef.current = { x: event.clientX - positionRef.current.x, y: event.clientY - positionRef.current.y };
    didDragRef.current = false;
    setDragging(true);
  };
  const handleClick = () => {
    if (didDragRef.current) return;
    showNextHint();
    setState("jumping", 850);
    nextDecisionRef.current = performance.now() + 850;
  };

  return (
    <div className={`pointer-events-none fixed inset-0 ${messageText !== null || menuOpen ? "z-[90]" : "z-[70]"}`} aria-label="Interactive birthday companion" style={{ visibility: pathname === "/" && homeHeroVisible ? "hidden" : undefined }}>
      {ready && (
        <div
          ref={petRef}
          className="pointer-events-auto absolute left-0 top-0 w-[96px] sm:w-[116px] touch-none will-change-transform"
          style={{ transform: "translate3d(0, 0, 0)" }}
          onPointerEnter={() => { pointerOverRef.current = true; }}
          onPointerLeave={() => { pointerOverRef.current = false; }}
        >
          <AnimatePresence>
            {messageText !== null && (
              <motion.div
                ref={hintRef}
                key={messageText}
                initial={{ opacity: 0, y: 10, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                style={hintPlacement}
                role="dialog"
                aria-label="Mascot information"
                className="absolute z-30 w-60 max-w-[min(15rem,85vw)] rounded-md border border-[#c98da5] bg-[#fff3f1] p-3 text-left text-xs leading-5 text-[#4b2840] shadow-[0_16px_45px_rgba(53,28,44,.22)]"
              >
                <button type="button" data-pet-close onClick={() => setMessageText(null)} aria-label="Close hint" className="absolute right-2 top-2 rounded-full p-1 text-[#8c3d61] hover:bg-[#f4dae3]"><X size={13} /></button>
                <p className="whitespace-pre-line pr-5">{messageText}</p>
                <span className="mt-2 block text-[10px] font-bold text-[#8c3d61]">Hints for this page</span>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onPointerDown={startDrag}
            onClick={handleClick}
            onContextMenu={openPetMenu}
            aria-label={mascot.ariaLabel + ". Drag to move, tap for a birthday hint."}
            aria-expanded={messageText !== null || menuOpen}
            className="group flex w-full cursor-grab flex-col items-center rounded-3xl p-1 active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8c3d61]"
          >
            <div className={`chibi-pet-sprite chibi-pet-${petState} ${reducedMotion ? "chibi-pet-reduced" : ""}`} data-facing={facingLeft ? "left" : "right"} data-pose={petState}>
              <CompanionSprite key={petMotion.version} outfit={wardrobe?.outfit ?? "classic"} state={petState} facingLeft={facingLeft} reducedMotion={Boolean(reducedMotion)} travelling={travellingRef} />
              <span className="pointer-events-none absolute -bottom-1 left-1/2 h-4 w-16 -translate-x-1/2 rounded-[50%] bg-[#5D344A]/20 blur-md" />
              <Sparkles className="pointer-events-none absolute right-0 top-[27%] z-20 h-4 w-4 text-[#DDA35F] drop-shadow" />
              <span className="pointer-events-none absolute left-0 top-[42%] z-20 h-2 w-2 rounded-full bg-white/70 blur-[1px]" />
            </div>
            <span className="mt-1 flex items-center gap-1 rounded-full border border-white/90 bg-[#fffaf7]/95 px-3 py-1.5 text-[10px] font-extrabold text-[#4b2840] shadow-[0_6px_20px_rgba(16,45,38,.16)]">
              <Sparkles size={11} />{mascot.label}
            </span>
            <span className="mt-1 text-[9px] font-semibold text-[#4b2840]/70 opacity-0 transition-opacity group-hover:opacity-100">drag · tap · choose an action</span>
          </button>
          <button type="button" data-pet-menu onPointerDown={(event) => event.stopPropagation()} onClick={togglePetMenu} aria-label="Choose a companion action or outfit" aria-expanded={menuOpen} className="absolute right-0 top-2 z-20 grid h-8 w-8 place-items-center rounded-full border border-[#8c3d61] bg-[#4b2840] text-[#fffaf7] shadow-md transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6814C]"><SlidersHorizontal size={15} /></button>
          <AnimatePresence>
            {menuOpen && (
              <motion.div data-pet-menu role="menu" style={menuPlacement} initial={{ opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.96 }} className="pet-action-menu absolute flex w-40 flex-col gap-1 rounded-md border border-[#c98da5] bg-[#fff3f1] p-2 text-left shadow-[0_12px_36px_rgba(16,44,43,.22)]">
                <p className="px-2 pb-1 text-[10px] font-extrabold text-[#8c3d61]">Nandhuuuu’s actions</p>
                {[
                  [roamingPaused ? "Resume roaming" : "Pause roaming", "pause"],
                  ["Follow cursor", "follow"], ["Walk around", "walk"], ["Run around", "run"],
                  ["Sit down", "sit"], ["Go to sleep", "sleep"],
                  ["Jump!", "jump"], ["Wake up", "wake"],
                ].map(([label, action]) => (
                  <button key={action} type="button" role="menuitem" onPointerDown={(event) => event.stopPropagation()} onClick={() => runPetAction(action as "pause" | "follow" | "walk" | "run" | "sit" | "sleep" | "jump" | "wake")} className="rounded-sm px-2 py-1.5 text-left text-[11px] font-semibold text-[#4b2840] transition-colors hover:bg-[#f4dae3]">{label}</button>
                ))}
                {wardrobe && <button type="button" role="menuitem" className="pet-wardrobe-action" onPointerDown={event => event.stopPropagation()} onClick={() => {
                  setMenuOpen(false);
                  setMessageText(null);
                  pointerOverRef.current = false;
                  petRef.current?.querySelector<HTMLButtonElement>("button[data-pet-menu]")?.focus();
                  wardrobe.openWardrobe();
                }}><Shirt size={15} aria-hidden="true" /> Change mascot</button>}
                <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => setMenuOpen(false)} className="mt-1 rounded-sm bg-[#8c3d61] px-2 py-1.5 text-[11px] font-bold text-white">Close menu</button>
              </motion.div>
            )}
          </AnimatePresence>
          {cursorNear && petState !== "dragging" && petState !== "sleeping" && (
            <span className="pointer-events-none absolute -top-2 right-1 text-[9px] text-[#DDA35F]">♡</span>
          )}
        </div>
      )}
    </div>
  );
}
