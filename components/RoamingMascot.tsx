"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { birthdayConfig } from "@/data/birthdayConfig";
import { Sparkles, X, ChevronDown, Shirt } from "lucide-react";
import CompanionSprite from "./CompanionSprite";
import { useCompanionWardrobe } from "./CompanionWardrobe";
import { getMascotOutfit } from "@/lib/mascotWardrobe";
import { getInitialPetPosition, getPetMenuPlacement, type PetMenuPlacement } from "@/lib/mascotLayout";
import type { PetState } from "@/lib/mascotAnimation";

type Point = { x: number; y: number };
type ActionId =
  | "pause"
  | "wave"
  | "jump"
  | "celebrate"
  | "curious"
  | "follow"
  | "walk"
  | "run"
  | "sit"
  | "sleep"
  | "wake";

const PET_WIDTH = 112;
const PET_HEIGHT = 160;
const EDGE_GAP = 10;
const WALK_SPEED = 74;
const RUN_SPEED = 160;
const ARRIVAL_DISTANCE = 6;
const CURSOR_RADIUS = 185;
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
  const [menuPlacement, setMenuPlacement] = useState<PetMenuPlacement>({
    left: 0,
    top: 0,
    width: 216,
    maxHeight: 380,
  });
  const [roamingPaused, setRoamingPaused] = useState(false);
  const [celebratingBurst, setCelebratingBurst] = useState(false);
  const introShownRef = useRef(false);
  const pathname = usePathname();
  const [petMotion, setPetMotion] = useState<{ state: PetState; version: number }>({ state: "idle", version: 0 });
  const petState = petMotion.state;
  const [facingLeft, setFacingLeft] = useState(false);
  const [initialPosition, setInitialPosition] = useState<Point | null>(null);
  const [dragging, setDragging] = useState(false);
  const [cursorNear, setCursorNear] = useState(false);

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
  const celebrationTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const pointerOverRef = useRef(false);
  const menuOpenRef = useRef(false);
  const hintOpenRef = useRef(false);
  const travellingRef = useRef(false);
  const roamingPausedRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const pathnameRef = useRef(pathname);
  const reducedMotion = useReducedMotion();
  const mascot = birthdayConfig.mascot;
  const currentOutfit = getMascotOutfit(wardrobe?.outfit ?? "classic");

  const pageHints = pathname.startsWith("/memories")
    ? [
        "Every photograph here is a favorite moment kept safe for you.",
        "Tap any memory to open it closely, or add a brand-new one whenever you like!",
        "Try shuffling the memory room to rediscover a surprise smile.",
      ]
    : pathname.startsWith("/letter")
      ? [
          "There is a sealed letter waiting right here — tap the heart seal to open it.",
          "Take your time reading every word; I will stay right here beside you.",
        ]
      : pathname.startsWith("/surprise")
        ? [
            "Close your eyes, make a heartfelt wish, and tap each glowing candle!",
            "Once all five flames go out, your birthday wish card opens.",
          ]
        : pathname.startsWith("/blog")
          ? [
              "Stories, notes, and birthday reflections live inside this journal.",
              "Tap any story card to read it in full.",
            ]
          : [
              "Happy Birthday, Sharmila! Every photo in our collection is right below.",
              "You can drag me anywhere, tap me to wave, or change my outfit anytime!",
              "Scroll down to explore the album, or visit your letter and wish cake.",
            ];

  const introMessage =
    "Hi Sharmila! I'm Nandhuuuu, your birthday companion. Drag me around, tap me for notes, or choose an action or outfit below!";

  const setState = useCallback((next: PetState, duration = 0) => {
    stateRef.current = next;
    setPetMotion((current) => ({ state: next, version: current.version + 1 }));
    stateDeadlineRef.current = duration > 0 ? performance.now() + duration : 0;
  }, []);

  useEffect(() => {
    roamingPausedRef.current = roamingPaused;
  }, [roamingPaused]);
  useEffect(() => {
    menuOpenRef.current = menuOpen;
  }, [menuOpen]);
  useEffect(() => {
    wardrobeOpenRef.current = wardrobeOpen;
  }, [wardrobeOpen]);
  useEffect(() => {
    hintOpenRef.current = messageText !== null;
  }, [messageText]);
  useEffect(() => {
    reducedMotionRef.current = Boolean(reducedMotion);
  }, [reducedMotion]);
  useEffect(() => {
    pathnameRef.current = pathname;
    setMessageText(null);
    setMessageIndex(0);
    setMenuOpen(false);
  }, [pathname]);

  const bounds = useCallback(() => {
    const width = petRef.current?.offsetWidth || PET_WIDTH;
    const height = petRef.current?.offsetHeight || PET_HEIGHT;
    const dock = petRef.current?.querySelector(".mascot-dock");
    const dockWidth = dock instanceof HTMLElement ? dock.offsetWidth : width;
    const dockOverflow = Math.max(0, (dockWidth - width) / 2);
    const minX = EDGE_GAP + dockOverflow;
    const maxY = Math.max(EDGE_GAP, window.innerHeight - height - EDGE_GAP);
    const navigationBottom = document.querySelector(".site-nav")?.getBoundingClientRect().bottom ?? 0;
    return {
      minX,
      maxX: Math.max(minX, window.innerWidth - width - minX),
      minY: Math.min(maxY, navigationBottom + EDGE_GAP),
      maxY,
    };
  }, []);

  const clampPoint = useCallback(
    (point: Point): Point => {
      const limit = bounds();
      return {
        x: Math.min(Math.max(point.x, limit.minX), limit.maxX),
        y: Math.min(Math.max(point.y, limit.minY), limit.maxY),
      };
    },
    [bounds],
  );

  const renderPosition = useCallback(() => {
    if (!petRef.current) return;
    const { x, y } = positionRef.current;
    petRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, []);

  useLayoutEffect(() => {
    if (!initialPosition || !petRef.current) return;
    positionRef.current = clampPoint(positionRef.current);
    destinationRef.current = clampPoint(destinationRef.current);
    renderPosition();
  }, [initialPosition, clampPoint, renderPosition]);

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
      const left = Math.min(
        Math.max(pet.left + pet.width / 2 - hint.width / 2, gap),
        window.innerWidth - hint.width - gap,
      );
      const preferredTop = pet.top - hint.height - gap;
      const top = Math.min(Math.max(preferredTop, gap), window.innerHeight - hint.height - gap);
      setHintPlacement({ left: left - pet.left, top: top - pet.top });
    };
    placeHint();
    window.addEventListener("resize", placeHint);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMessageText(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", placeHint);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [messageText, renderPosition]);

  const chooseDestination = useCallback(
    (near?: Point, running = false) => {
      const limit = bounds();
      const current = positionRef.current;
      let next: Point;
      if (near) {
        const angle = Math.random() * Math.PI * 2;
        const radius = randomBetween(48, 86);
        next = { x: near.x + Math.cos(angle) * radius, y: near.y + Math.sin(angle) * radius };
      } else {
        const spreadX = Math.min(320, Math.max(110, limit.maxX * 0.45));
        const spreadY = Math.min(220, Math.max(90, limit.maxY * 0.35));
        next = {
          x: current.x + randomBetween(-spreadX, spreadX),
          y: current.y + randomBetween(-spreadY, spreadY),
        };
      }
      destinationRef.current = clampPoint(next);
      if (!near && distance(current, destinationRef.current) < 64) {
        destinationRef.current = clampPoint({
          x: current.x + (current.x > limit.maxX / 2 ? -150 : 150),
          y: current.y,
        });
      }
      const dx = destinationRef.current.x - current.x;
      if (Math.abs(dx) > 2) {
        facingLeftRef.current = dx < 0;
        setFacingLeft(dx < 0);
      }
      setState(near ? "following" : running ? "running" : "walking");
      followDeadlineRef.current = near ? performance.now() + 8_500 : 0;
    },
    [bounds, clampPoint, setState],
  );

  const triggerCelebrate = useCallback(() => {
    setCelebratingBurst(true);
    setState("jumping", 900);
    if (celebrationTimerRef.current !== null) {
      window.clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = null;
    }
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = null;
    }
    celebrationTimerRef.current = window.setTimeout(() => {
      celebrationTimerRef.current = null;
      setState("waving", 2_200);
      burstTimerRef.current = window.setTimeout(() => {
        burstTimerRef.current = null;
        setCelebratingBurst(false);
      }, 1_600);
    }, 900);
  }, [setState]);

  useEffect(() => {
    const onCelebrate = () => triggerCelebrate();
    window.addEventListener("mascot-celebrate", onCelebrate);
    return () => {
      window.removeEventListener("mascot-celebrate", onCelebrate);
      if (celebrationTimerRef.current !== null) {
        window.clearTimeout(celebrationTimerRef.current);
        celebrationTimerRef.current = null;
      }
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
        burstTimerRef.current = null;
      }
    };
  }, [triggerCelebrate]);

  useEffect(() => {
    if (!mascot.enabled) return;

    lastActivityRef.current = Date.now();
    const width = window.innerWidth < 640 ? 96 : PET_WIDTH;
    const navBottom = document.querySelector(".site-nav")?.getBoundingClientRect().bottom ?? 0;
    const initial = getInitialPetPosition(
      window.innerWidth,
      window.innerHeight,
      width,
      PET_HEIGHT,
      navBottom,
      EDGE_GAP,
    );
    positionRef.current = initial;
    destinationRef.current = initial;
    setInitialPosition(initial);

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
    const onPointerDown = (event: PointerEvent) => {
      lastActivityRef.current = Date.now();
      if (
        stateRef.current === "following" &&
        !(event.target as HTMLElement).closest("[data-pet-root]")
      ) {
        cursorRef.current = { x: event.clientX, y: event.clientY };
        followDeadlineRef.current = performance.now() + 8_500;
      }
    };
    const onActivity = () => {
      lastActivityRef.current = Date.now();
    };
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

      // Always advance active movement and timed animations so user-triggered actions never stall.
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
        const isFollowing = stateRef.current === "following";
        const followExpired = isFollowing && now > followDeadlineRef.current;
        const followStandRadius = 68;

        if ((!isFollowing && remaining <= ARRIVAL_DISTANCE) || followExpired) {
          if (!isFollowing && remaining <= ARRIVAL_DISTANCE) positionRef.current = destination;
          renderPosition();
          setState("idle");
          nextDecisionRef.current = now + randomBetween(2_400, 5_500);
        } else if (isFollowing && remaining <= followStandRadius) {
          // Wait politely beside the cursor/tap until it moves farther away or follow window ends.
          travellingRef.current = false;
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

      if (
        (stateRef.current === "curious" ||
          stateRef.current === "jumping" ||
          stateRef.current === "waving") &&
        stateDeadlineRef.current &&
        now >= stateDeadlineRef.current
      ) {
        setState("idle");
        nextDecisionRef.current = now + randomBetween(2_000, 4_200);
      }

      if (stateRef.current === "sitting" && stateDeadlineRef.current && now >= stateDeadlineRef.current) {
        setState("rising", 850);
      }

      if (stateRef.current === "sleeping" && stateDeadlineRef.current && now >= stateDeadlineRef.current) {
        setState("waking", 1600);
      }

      if (
        (stateRef.current === "waking" || stateRef.current === "rising") &&
        stateDeadlineRef.current &&
        now >= stateDeadlineRef.current
      ) {
        setState("idle");
        nextDecisionRef.current = now + 1800;
      }

      // Autonomous decisions pause gently on hover, open menus, letter reading, or reduced motion.
      const pauseAutonomous =
        roamingPausedRef.current ||
        pointerOverRef.current ||
        menuOpenRef.current ||
        hintOpenRef.current ||
        wardrobeOpenRef.current ||
        reducedMotionRef.current ||
        pathnameRef.current.startsWith("/letter");

      if (!pauseAutonomous && stateRef.current === "idle") {
        const cursor = cursorRef.current;
        const petCenter = {
          x: positionRef.current.x + PET_WIDTH / 2,
          y: positionRef.current.y + PET_HEIGHT / 2,
        };
        const cursorDistance = cursor ? distance(petCenter, cursor) : Infinity;

        if (cursorDistance < CURSOR_RADIUS && now - lastCursorReactionRef.current > 3_200) {
          lastCursorReactionRef.current = now;
          setCursorNear(true);
          if (Math.random() < 0.26) {
            setState("waving", 2_000);
          } else {
            setState("curious", 2_200);
          }
        } else if (cursorDistance >= CURSOR_RADIUS) {
          setCursorNear(false);
        }

        if (stateRef.current === "idle" && now >= nextDecisionRef.current) {
          if (Date.now() - lastActivityRef.current > INACTIVITY_BEFORE_SLEEP && Math.random() < 0.7) {
            setState("sleeping", randomBetween(8_000, 15_000));
          } else {
            const roll = Math.random();
            if (roll < 0.14) setState("sitting", randomBetween(3_500, 6_500));
            else if (roll < 0.24) setState("waving", 2_200);
            else if (roll < 0.32) setState("curious", 2_200);
            else chooseDestination();
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    }

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("keydown", onActivity);
    document.addEventListener("visibilitychange", onVisibility);
    nextDecisionRef.current = performance.now() + 2_200;
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onActivity);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [mascot.enabled, clampPoint, chooseDestination, renderPosition, setState]);

  const moveDraggedPet = useCallback(
    (clientX: number, clientY: number) => {
      positionRef.current = clampPoint({
        x: clientX - dragOffsetRef.current.x,
        y: clientY - dragOffsetRef.current.y,
      });
      renderPosition();
    },
    [clampPoint, renderPosition],
  );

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
        nextDecisionRef.current = performance.now() + randomBetween(1_200, 2_400);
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

  if (!mascot.enabled) return null;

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
    if (!menuOpen) {
      setMessageText(null);
      if (petRef.current) {
        const petRect = petRef.current.getBoundingClientRect();
        const dockRect = petRef.current.querySelector(".mascot-dock")?.getBoundingClientRect();
        const left = dockRect ? Math.min(petRect.left, dockRect.left) : petRect.left;
        const top = dockRect ? Math.min(petRect.top, dockRect.top) : petRect.top;
        const right = dockRect ? Math.max(petRect.right, dockRect.right) : petRect.right;
        const bottom = dockRect ? Math.max(petRect.bottom, dockRect.bottom) : petRect.bottom;
        const unionRect = {
          left,
          top,
          right,
          bottom,
          width: right - left,
          height: bottom - top,
        };
        const placement = getPetMenuPlacement(unionRect, window.innerWidth, window.innerHeight);
        setMenuPlacement({
          ...placement,
          left: unionRect.left + placement.left - petRect.left,
          top: placement.top !== undefined ? unionRect.top + placement.top - petRect.top : undefined,
          bottom: placement.bottom !== undefined ? placement.bottom + (petRect.bottom - unionRect.bottom) : undefined,
        });
      }
    }
    setMenuOpen((open) => !open);
  };

  const runPetAction = (action: ActionId) => {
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
      const target = cursorRef.current ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      chooseDestination({ x: target.x - PET_WIDTH / 2, y: target.y - PET_HEIGHT / 2 });
    }
    if (action === "walk") chooseDestination();
    if (action === "run") chooseDestination(undefined, true);
    if (action === "wave") setState("waving", 2_200);
    if (action === "jump") setState("jumping", 850);
    if (action === "celebrate") triggerCelebrate();
    if (action === "curious") setState("curious", 2_200);
    if (action === "sit") setState("sitting", 8_000);
    if (action === "sleep") setState("sleeping", 15_000);
    if (action === "wake") {
      if (stateRef.current === "sleeping") setState("waking", 1_600);
      else if (stateRef.current === "sitting") setState("rising", 850);
      else setState("waving", 1_600);
    }
  };

  const startDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest("[data-pet-close], [data-pet-menu]")) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
    dragOffsetRef.current = {
      x: event.clientX - positionRef.current.x,
      y: event.clientY - positionRef.current.y,
    };
    didDragRef.current = false;
    setDragging(true);
  };

  const handleSpriteClick = () => {
    if (didDragRef.current) return;
    showNextHint();
    setState("waving", 2_000);
    nextDecisionRef.current = performance.now() + 2_000;
  };

  const actionItems: readonly [string, ActionId][] = [
    ["Wave hello", "wave"],
    ["Jump!", "jump"],
    ["Celebrate!", "celebrate"],
    ["Think", "curious"],
    ["Walk", "walk"],
    ["Run", "run"],
    ["Follow me", "follow"],
    ["Sit down", "sit"],
    ["Take a nap", "sleep"],
    ["Wake up", "wake"],
  ];

  return (
    <div
      className={`pointer-events-none fixed inset-0 ${messageText !== null || menuOpen ? "z-[90]" : "z-[70]"}`}
      aria-label="Interactive birthday companion"
    >
      {initialPosition && (
        <div
          ref={petRef}
          data-pet-root
          className="pointer-events-auto absolute left-0 top-0 w-[96px] sm:w-[112px] touch-none will-change-transform flex flex-col items-center"
          style={{ transform: `translate3d(${initialPosition.x}px, ${initialPosition.y}px, 0)` }}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") pointerOverRef.current = true;
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") pointerOverRef.current = false;
          }}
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
                aria-label="Nandhuuuu birthday note"
                className="absolute z-30 w-60 max-w-[min(15rem,85vw)] rounded-xl border border-[#e5d3eb] bg-[#ffffff] p-3.5 text-left text-xs leading-5 text-[#2a1e2e] shadow-[0_16px_42px_rgba(42,30,46,.18)]"
              >
                <button
                  type="button"
                  data-pet-close
                  onClick={() => setMessageText(null)}
                  aria-label="Close note"
                  className="absolute right-2 top-2 rounded-full p-1 text-[#8b3d6f] hover:bg-[#f4ecf9]"
                >
                  <X size={13} />
                </button>
                <p className="whitespace-pre-line pr-5">{messageText}</p>
                <span className="mt-2 block text-[10px] font-bold text-[#8b3d6f]">Nandhuuuu · Tap again for more</span>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onPointerDown={startDrag}
            onClick={handleSpriteClick}
            onContextMenu={(event) => {
              event.preventDefault();
              event.stopPropagation();
              togglePetMenu();
            }}
            aria-label={`${mascot.ariaLabel}. Drag to move, tap to wave and read a note.`}
            className="group relative flex w-full cursor-grab flex-col items-center rounded-3xl p-0.5 active:cursor-grabbing"
          >
            <div
              className={`chibi-pet-sprite chibi-pet-${petState} ${reducedMotion ? "chibi-pet-reduced" : ""}`}
              data-facing={facingLeft ? "left" : "right"}
              data-pose={petState}
            >
              <CompanionSprite
                outfit={wardrobe?.outfit ?? "classic"}
                state={petState}
                facingLeft={facingLeft}
                reducedMotion={Boolean(reducedMotion)}
                travelling={travellingRef}
              />
              <span className="pointer-events-none absolute -bottom-1 left-1/2 h-3.5 w-14 -translate-x-1/2 rounded-[50%] bg-[#5c366b]/20 blur-md" />
            </div>
          </button>

          <div className="mascot-dock">
            <button
              type="button"
              onClick={handleSpriteClick}
              className="mascot-dock__name"
              aria-label="Hear from Nandhuuuu"
            >
              <Sparkles size={11} aria-hidden="true" />
              <span>{mascot.label}</span>
            </button>
            <button
              type="button"
              data-pet-menu
              onPointerDown={(event) => event.stopPropagation()}
              onClick={togglePetMenu}
              aria-label="Open Nandhuuuu actions and outfits"
              aria-expanded={menuOpen}
              className="mascot-dock__actions"
            >
              <ChevronDown size={14} aria-hidden="true" />
            </button>
          </div>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                data-pet-menu
                role="menu"
                style={{
                  left: menuPlacement.left,
                  top: menuPlacement.top ?? "auto",
                  bottom: menuPlacement.bottom ?? "auto",
                  width: menuPlacement.width,
                  maxHeight: menuPlacement.maxHeight,
                }}
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                className="pet-action-menu absolute z-30"
              >
                <div className="mb-2 flex items-center justify-between px-1">
                  <p className="text-[11px] font-extrabold text-[#8b3d6f]">Nandhuuuu&apos;s actions</p>
                  <button
                    type="button"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => setMenuOpen(false)}
                    aria-label="Close actions menu"
                    className="rounded-full p-1 text-[#63506b] hover:bg-[#f4ecf9]"
                  >
                    <X size={13} />
                  </button>
                </div>

                <div className="pet-action-grid">
                  {actionItems.map(([label, action]) => (
                    <button
                      key={action}
                      type="button"
                      role="menuitem"
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={() => runPetAction(action)}
                      className="pet-action-btn"
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => runPetAction("pause")}
                  className="pet-action-btn mt-1.5 w-full justify-center"
                >
                  {roamingPaused ? "Resume roaming" : "Pause roaming"}
                </button>

                {wardrobe && (
                  <button
                    type="button"
                    role="menuitem"
                    className="pet-wardrobe-action"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => {
                      setMenuOpen(false);
                      setMessageText(null);
                      pointerOverRef.current = false;
                      wardrobe.openWardrobe();
                    }}
                  >
                    <span className="flex items-center gap-1.5">
                      <Shirt size={14} aria-hidden="true" /> Outfits
                    </span>
                    <span className="text-[10px] font-semibold text-[#63506b]">{currentOutfit.label} ▾</span>
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {(cursorNear || celebratingBurst) && petState !== "dragging" && petState !== "sleeping" && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 right-1 flex items-center gap-1 text-xs font-bold text-[#8b3d6f]"
            >
              {celebratingBurst ? "✨ ♡ ✨" : "♡"}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
