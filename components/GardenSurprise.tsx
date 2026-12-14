"use client";

import { useState } from "react";
import confetti from "canvas-confetti";
import { useReducedMotion } from "framer-motion";
import { ArrowRight, RotateCcw, X } from "lucide-react";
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
    if (!reducedMotion) {
      const style = getComputedStyle(document.documentElement);
      void confetti({ particleCount: 110, spread: 75, startVelocity: 35, colors: ["--ks-accent", "--ks-art", "--ks-finalaccent", "--ks-gold"].map(token => style.getPropertyValue(token).trim()), origin: { y: .55 } });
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
      <div className="wish-experience__inner">
        <div className="wish-experience__copy">
          <p className="garden-kicker">A little birthday ritual</p>
          <h1 id="wish-title">Close your eyes.<br /><em>Make a wish.</em></h1>
          <p>Five candles, one wish. Tap each flame, then see what is waiting for you.</p>
          <div className="wish-experience__instruction"><span>01</span><p>{allOut ? "Your wish is on its way." : "Tap the candles to blow them out."}</p></div>
          <div className="wish-progress"><span>{5 - remaining} of 5 candles blown out</span><progress max={5} value={5 - remaining} aria-label="Candles blown out" /></div>
          <div className="wish-experience__actions">
            <button type="button" className="garden-button garden-button--light" disabled={!allOut} onClick={() => setWishOpen(true)}>Open your birthday wish <ArrowRight size={18} /></button>
            <button type="button" className="wish-experience__restart" disabled={remaining === 5} onClick={restart}><RotateCcw size={15} /> Start again</button>
          </div>
        </div>
        <div className="wish-experience__stage">
          <div className="wish-experience__halo" aria-hidden="true" />
          <GardenCake key={cakeKey} onAllCandlesOut={finishCandles} onRemainingChange={setRemaining} />
        </div>
      </div>
      <p className="wish-experience__aside">A little light for the year ahead.</p>
      {wishOpen && (
        <KeepsakeDialog className="wish-modal" label="Your birthday wish" onClose={() => setWishOpen(false)}>
          <div className="wish-modal__card" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="wish-modal__close" onClick={() => setWishOpen(false)} aria-label="Close birthday wish"><X size={21} /></button>
            <span className="wish-modal__star" aria-hidden="true">✳</span>
            <p className="garden-kicker garden-kicker--dark">For Sharmila</p>
            <h2 id="wish-modal-title">{copy.modalTitle}</h2>
            <p className="wish-modal__wish">{copy.modalWish}</p>
            <p className="wish-modal__more">{copy.modalCopy}</p>
            <button type="button" className="garden-button" onClick={() => { setWishOpen(false); window.dispatchEvent(new Event("final-scene")); }}>One last message <ArrowRight size={18} /></button>
          </div>
        </KeepsakeDialog>
      )}
    </section>
  );
}
