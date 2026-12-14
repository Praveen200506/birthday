"use client";

import { useEffect, useRef, useState } from "react";

export default function GardenCake({ onAllCandlesOut, onRemainingChange }: { onAllCandlesOut: () => void; onRemainingChange?: (remaining: number) => void }) {
  const [candles, setCandles] = useState([true, true, true, true, true]);
  const remaining = candles.filter(Boolean).length;
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);

  const blowOut = (index: number) => {
    if (!candles[index]) return;
    const next = candles.map((lit, candleIndex) => candleIndex === index ? false : lit);
    setCandles(next);
    const count = next.filter(Boolean).length;
    onRemainingChange?.(count);
    if (count === 0) timer.current = window.setTimeout(onAllCandlesOut, 850);
  };

  return (
    <div className="wish-cake" aria-label={"Birthday cake with " + remaining + " candles still lit"}>
      <div className="wish-cake__candles">
        {candles.map((lit, index) => (
          <button type="button" key={index} onClick={() => blowOut(index)} disabled={!lit} className={"wish-cake__candle" + (lit ? " is-lit" : "")} aria-label={"Blow out candle " + (index + 1)} aria-pressed={!lit}>
            <span className="wish-cake__flame" aria-hidden="true" />
            <span className="wish-cake__wick" aria-hidden="true" />
            <span className="wish-cake__wax" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="wish-cake__top" aria-hidden="true" />
      <div className="wish-cake__icing" aria-hidden="true" />
      <div className="wish-cake__body" aria-hidden="true"><span>Happy birthday</span></div>
      <div className="wish-cake__base" aria-hidden="true" />
      <div className="wish-cake__plate" aria-hidden="true" />
      <p className="wish-cake__count" role="status">{remaining === 0 ? "Your wish is ready." : remaining + " candles glowing"}</p>
    </div>
  );
}
