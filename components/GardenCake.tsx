"use client";

import { useEffect, useRef, useState } from "react";

export default function GardenCake({
  onAllCandlesOut,
  onRemainingChange,
}: {
  onAllCandlesOut: () => void;
  onRemainingChange?: (remaining: number) => void;
}) {
  const [candles, setCandles] = useState([true, true, true, true, true]);
  const [puffed, setPuffed] = useState<boolean[]>([false, false, false, false, false]);
  const candlesRef = useRef(candles);
  const remaining = candles.filter(Boolean).length;
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const blowOut = (index: number) => {
    if (!candlesRef.current[index]) return;
    const next = candlesRef.current.map((lit, candleIndex) => (candleIndex === index ? false : lit));
    candlesRef.current = next;
    setCandles(next);
    setPuffed((prev) => prev.map((wasPuffed, candleIndex) => (candleIndex === index ? true : wasPuffed)));
    const count = next.filter(Boolean).length;
    onRemainingChange?.(count);
    if (count === 0 && timer.current === null) {
      timer.current = window.setTimeout(onAllCandlesOut, 750);
    }
  };

  return (
    <div className="wish-cake" aria-label={`Birthday cake with ${remaining} candles still lit`}>
      <div className="wish-cake__candles">
        {candles.map((lit, index) => (
          <button
            type="button"
            key={index}
            onClick={() => blowOut(index)}
            disabled={!lit}
            className={"wish-cake__candle" + (lit ? " is-lit" : "")}
            aria-label={lit ? `Blow out candle ${index + 1}` : `Candle ${index + 1} blown out`}
            aria-pressed={!lit}
          >
            <span className="wish-cake__flame" aria-hidden="true" />
            {puffed[index] && <span className="wish-cake__puff" aria-hidden="true" />}
            <span className="wish-cake__wick" aria-hidden="true" />
            <span className="wish-cake__wax" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="wish-cake__top" aria-hidden="true" />
      <div className="wish-cake__icing" aria-hidden="true" />
      <div className="wish-cake__body" aria-hidden="true">
        <span>Happy birthday</span>
      </div>
      <div className="wish-cake__base" aria-hidden="true" />
      <div className="wish-cake__plate" aria-hidden="true" />
      <p className="wish-cake__count" role="status">
        {remaining === 0 ? "Your wish is ready." : `${remaining} ${remaining === 1 ? "flame" : "flames"} glowing`}
      </p>
    </div>
  );
}
