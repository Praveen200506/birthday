"use client";

import { useState } from "react";
import confetti from "canvas-confetti";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { ArrowRight, RotateCcw, Sparkles, X } from "lucide-react";
import { birthdayConfig } from "@/data/birthdayConfig";
import GardenCake from "./GardenCake";
import KeepsakeDialog from "./KeepsakeDialog";

export default function GardenSurprise() {
  const [allOut, setAllOut] = useState(false);
  const [remaining, setRemaining] = useState(5);
  const [wishOpen, setWishOpen] = useState(false);
  const [cakeKey, setCakeKey] = useState(0);
  const reducedMotion = useReducedMotion();
  const copy = birthdayConfig.surprise;

  const finishCandles = () => {
    setAllOut(true);
    window.dispatchEvent(new CustomEvent("mascot-celebrate"));
    if (!reducedMotion) {
      void confetti({
        particleCount: 120,
        spread: 85,
        startVelocity: 38,
        colors: ["#e8b5f5", "#f6b7d4", "#8b3d6f", "#f1c683", "#ffffff"],
        origin: { y: 0.56 },
      });
    }
  };

  const restart = () => {
    setWishOpen(false);
    setAllOut(false);
    setRemaining(5);
    setCakeKey((key) => key + 1);
  };

  return (
    <section className="wish-experience" aria-labelledby="wish-title">
      <div className="ambient-layer" aria-hidden="true">
        <Sparkles className="ambient-sparkle ambient-sparkle--one" size={16} />
        <Sparkles className="ambient-sparkle ambient-sparkle--two" size={14} />
      </div>

      <div className="wish-experience__inner">
        <div className="wish-experience__copy">
          <p className="garden-kicker">{copy.eyebrow}</p>
          <h1 id="wish-title">
            Close your eyes.
            <br />
            <em>Make a wish.</em>
          </h1>
          <p>{copy.instructions}</p>

          <div className="wish-experience__status" role="status">
            <strong>{5 - remaining} / 5</strong>
            <span>{allOut ? "All five wishes are on their way." : "Tap each glowing flame."}</span>
          </div>

          {allOut && (
            <div className="wish-experience__actions">
              <button type="button" className="garden-button" onClick={() => setWishOpen(true)}>
                Open your birthday wish <ArrowRight size={17} />
              </button>
              <button type="button" className="wish-experience__restart" onClick={restart}>
                <RotateCcw size={15} /> Relight candles
              </button>
            </div>
          )}
        </div>

        <div className="wish-experience__stage">
          <div className="wish-experience__halo" aria-hidden="true" />
          <GardenCake key={cakeKey} onAllCandlesOut={finishCandles} onRemainingChange={setRemaining} />
        </div>
      </div>

      <p className="wish-experience__aside">A gentle light for the year ahead.</p>

      {wishOpen && (
        <KeepsakeDialog className="wish-modal" label="Your birthday wish" onClose={() => setWishOpen(false)}>
          <div className="wish-modal__card" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="wish-modal__close"
              onClick={() => setWishOpen(false)}
              aria-label="Close birthday wish"
            >
              <X size={20} />
            </button>
            <span className="wish-modal__star" aria-hidden="true">
              <Sparkles size={22} />
            </span>
            <p className="garden-kicker">For Sharmila</p>
            <h2 id="wish-modal-title">{copy.modalTitle}</h2>
            <p className="wish-modal__wish">{copy.modalWish}</p>
            <p className="wish-modal__more">{copy.modalCopy}</p>
            <button
              type="button"
              className="garden-button"
              onClick={() => {
                setWishOpen(false);
                window.dispatchEvent(new Event("final-scene"));
              }}
            >
              One last message <ArrowRight size={17} />
            </button>
          </div>
        </KeepsakeDialog>
      )}
    </section>
  );
}
