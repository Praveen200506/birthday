"use client";

import { useEffect, useRef, type RefObject } from "react";
import { getPetFrame, petAnimations, type PetState } from "@/lib/mascotAnimation";
import petFrameMetadata from "@/data/mascotFrames.json";

type Props = {
  state: PetState;
  facingLeft: boolean;
  reducedMotion: boolean;
  travelling: RefObject<boolean>;
};

const cachedClassicSheets = new Map<string, HTMLImageElement>();

function getClassicSheet(src: string) {
  const existing = cachedClassicSheets.get(src);
  if (existing) return existing;
  const img = new window.Image();
  img.src = src;
  cachedClassicSheets.set(src, img);
  return img;
}

export default function MascotSprite({ state, facingLeft, reducedMotion, travelling }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const animation = petAnimations[state];
  const firstFrame = getPetFrame(state, 0, reducedMotion);

  useEffect(() => {
    const sprite = ref.current;
    if (!sprite) return;
    const context = sprite.getContext("2d");
    if (!context) return;
    const sheet = petFrameMetadata[animation.sheet];
    const source = getClassicSheet(sheet.src);
    let request = 0;
    let previous = 0;
    let elapsed = 0;
    let lastFrame = "";
    const locomotion = state === "walking" || state === "running" || state === "following";

    const drawCurrentFrame = (now: number) => {
      if (previous && !document.hidden && (!locomotion || travelling.current)) {
        elapsed += Math.min(now - previous, 100);
      }
      previous = now;
      const frame = getPetFrame(state, elapsed, reducedMotion);
      const frameId = `${frame.row}:${frame.column}`;
      if (source.complete && source.naturalWidth && lastFrame !== frameId) {
        const row = sheet.rows[frame.row];
        const bounds = row.frames[frame.column];
        const scale = 200 / sheet.referenceHeight;
        const width = bounds.width * scale;
        const height = bounds.height * scale;
        const left = (256 - width) / 2;
        const top = 234 - (row.baseline - bounds.y) * scale;
        context.clearRect(0, 0, 256, 256);
        context.drawImage(source, bounds.x, bounds.y, bounds.width, bounds.height, left, top, width, height);
        sprite.dataset.frame = frameId;
        lastFrame = frameId;
      }
      if (!reducedMotion || !lastFrame) request = requestAnimationFrame(drawCurrentFrame);
    };

    const onLoad = () => {
      if (!lastFrame) drawCurrentFrame(performance.now());
    };
    source.addEventListener("load", onLoad);
    drawCurrentFrame(performance.now());

    return () => {
      cancelAnimationFrame(request);
      source.removeEventListener("load", onLoad);
    };
  }, [state, reducedMotion, travelling, animation.sheet]);

  return (
    <canvas
      ref={ref}
      width={256}
      height={256}
      aria-hidden="true"
      className="chibi-pet-portrait relative z-10 block w-full select-none"
      data-frame={`${firstFrame.row}:${firstFrame.column}`}
      data-sheet={animation.sheet}
      style={{
        transform: `scaleX(${facingLeft ? -1 : 1})`,
      }}
    />
  );
}
