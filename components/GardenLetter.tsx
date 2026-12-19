"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Heart, RotateCcw } from "lucide-react";
import { birthdayConfig } from "@/data/birthdayConfig";

type LetterPhase = "mail" | "horizontal" | "vertical" | "open";

export default function GardenLetter() {
  const [phase, setPhase] = useState<LetterPhase>("mail");
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const foldedPaper = useRef<HTMLButtonElement | null>(null);
  const letterHeading = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (phase === "open") letterHeading.current?.focus({ preventScroll: true });
    else if (phase === "horizontal") foldedPaper.current?.focus({ preventScroll: true });
  }, [phase]);

  const advanceFold = () => {
    setPhase((current) => (current === "horizontal" ? "vertical" : current === "vertical" ? "open" : current));
  };

  const startFold = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    suppressClick.current = false;
    pointerStart.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    const flap = event.currentTarget.querySelector<HTMLElement>(
      phase === "horizontal" ? ".letter-experience__fold-top" : ".letter-experience__fold-side",
    );
    flap?.style.setProperty("transition-duration", "0s");
  };

  const pullFold = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerStart.current) return;
    const distance =
      phase === "horizontal" ? pointerStart.current.y - event.clientY : event.clientX - pointerStart.current.x;
    const progress = Math.min(Math.max(distance / 150, 0), 1);
    const angle = `${160 * progress}deg`;
    event.currentTarget.style.setProperty(
      phase === "horizontal" ? "--horizontal-angle" : "--vertical-angle",
      phase === "horizontal" ? `-${angle}` : angle,
    );
  };

  const resetFold = (button: HTMLButtonElement) => {
    pointerStart.current = null;
    button.style.removeProperty("--horizontal-angle");
    button.style.removeProperty("--vertical-angle");
    button.querySelector<HTMLElement>(".letter-experience__fold-top")?.style.removeProperty("transition-duration");
    button.querySelector<HTMLElement>(".letter-experience__fold-side")?.style.removeProperty("transition-duration");
  };

  const finishFold = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerStart.current) return;
    const dx = event.clientX - pointerStart.current.x;
    const dy = pointerStart.current.y - event.clientY;
    const total = Math.hypot(dx, dy);
    const directional = phase === "horizontal" ? dy : dx;
    resetFold(event.currentTarget);
    suppressClick.current = true;
    if (total < 10 || directional >= 24) advanceFold();
  };

  const cancelFold = (event: React.PointerEvent<HTMLButtonElement>) => {
    resetFold(event.currentTarget);
  };

  const subtitle =
    phase === "mail"
      ? "Tap the wax seal to open the envelope."
      : phase === "horizontal"
        ? "Pull upward or tap to unfold the first crease."
        : phase === "vertical"
          ? "One gentle fold left — pull right or tap."
          : "Written with warmth, just for your birthday.";

  return (
    <section className={`letter-experience letter-experience--${phase}`} aria-label="Birthday letter">
      <header className="letter-chapter">
        <p className="garden-kicker">A few words, kept close</p>
        <h1>{phase === "open" ? "A letter for you." : "You have a letter."}</h1>
        <p aria-live="polite">{subtitle}</p>
      </header>

      <div className="letter-experience__stage">
        <button
          type="button"
          className="letter-experience__mail"
          aria-label="Open the envelope and take out the letter"
          aria-hidden={phase !== "mail"}
          tabIndex={phase === "mail" ? 0 : -1}
          onClick={() => setPhase("horizontal")}
        >
          <span className="letter-experience__mail-flap" aria-hidden="true" />
          <span className="letter-experience__mail-front" aria-hidden="true" />
          <span className="letter-experience__seal" aria-hidden="true">
            <Heart size={18} fill="currentColor" />
          </span>
          <span className="letter-experience__mail-to">For Sharmila</span>
          <span className="letter-experience__mail-hint">Tap to open</span>
        </button>

        {phase !== "mail" && (
          <button
            ref={foldedPaper}
            type="button"
            className="letter-experience__fold"
            aria-label={
              phase === "horizontal"
                ? "Unfold the paper upward, first fold"
                : "Unfold the paper to the right, second fold"
            }
            aria-hidden={phase === "open"}
            tabIndex={phase === "open" ? -1 : 0}
            onPointerDown={startFold}
            onPointerMove={pullFold}
            onPointerUp={finishFold}
            onPointerCancel={cancelFold}
            onClick={() => {
              if (suppressClick.current) suppressClick.current = false;
              else advanceFold();
            }}
          >
            <span className="letter-experience__fold-sheet">
              <span className="letter-experience__fold-top" aria-hidden="true" />
              <span className="letter-experience__fold-side" aria-hidden="true" />
              <span className="letter-experience__fold-to">For Sharmila</span>
              <span className="letter-experience__fold-instruction">
                {phase === "horizontal" ? "Pull up or tap to unfold" : "Pull right or tap to open"}
              </span>
            </span>
          </button>
        )}

        {phase === "open" && (
          <article id="birthday-letter-content" className="letter-experience__paper">
            <h2 id="letter-title" ref={letterHeading} tabIndex={-1} className="letter-experience__salutation">
              {birthdayConfig.letter.salutation}
            </h2>
            <p className="letter-experience__message">{birthdayConfig.letter.message}</p>
            <p className="letter-experience__signoff">{birthdayConfig.letter.signOff}</p>
          </article>
        )}
      </div>

      <div className="letter-chapter__actions">
        {phase === "open" ? (
          <>
            <button type="button" className="quiet-action" onClick={() => setPhase("mail")}>
              <RotateCcw size={15} /> Fold back into envelope
            </button>
            <Link className="garden-button" href="/surprise">
              Make a birthday wish <ArrowRight size={17} />
            </Link>
          </>
        ) : (
          <button type="button" className="quiet-action" onClick={() => setPhase("open")}>
            Read directly
          </button>
        )}
      </div>
    </section>
  );
}
