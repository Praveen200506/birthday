import { getOutfitFrame } from "./mascotOutfitFrames";
import type { PetState } from "./mascotAnimation";
import type { MascotOutfit } from "./mascotWardrobe";

const sheets = new Map<MascotOutfit, HTMLImageElement>();
const CELL = 256;
function getSheet(outfit: MascotOutfit) {
  const existing = sheets.get(outfit);
  if (existing) return existing;
  const image = new Image();
  image.src = `/pet/outfits/actions/${outfit}.webp`;
  sheets.set(outfit, image);
  return image;
}

export function animateOutfit(canvas: HTMLCanvasElement, outfit: MascotOutfit, state: PetState,
  reducedMotion: boolean, isTravelling: () => boolean, onFailure: () => void): () => void {
  const context = canvas.getContext("2d");
  if (!context) { onFailure(); return () => {}; }
  const source = getSheet(outfit);
  const locomotion = state === "walking" || state === "running" || state === "following";
  let active = true, request = 0, previous: number | undefined, elapsed = 0, last = -1;
  const fail = () => {
    if (!active) return;
    active = false;
    cancelAnimationFrame(request);
    if (sheets.get(outfit) === source) sheets.delete(outfit);
    onFailure();
  };
  const draw = (now: number) => {
    if (!active) return;
    if (previous !== undefined && !document.hidden && (!locomotion || isTravelling())) {
      elapsed += Math.max(0, Math.min(now - previous, 100));
    }
    previous = now;
    const frame = getOutfitFrame(state, elapsed, reducedMotion);
    if (frame !== last) {
      context.clearRect(0, 0, CELL, CELL);
      context.drawImage(source, frame % 4 * CELL, Math.floor(frame / 4) * CELL, CELL, CELL, 0, 0, CELL, CELL);
      canvas.dataset.frame = String(frame);
      last = frame;
    }
    if (!reducedMotion) request = requestAnimationFrame(draw);
  };
  const ready = () => {
    if (!active || previous !== undefined) return;
    if (source.naturalWidth !== CELL * 4 || source.naturalHeight !== CELL * 3) { fail(); return; }
    // Draw immediately from the cached sheet after action changes, then animate.
    draw(performance.now());
  };
  source.addEventListener("load", ready);
  source.addEventListener("error", fail);
  if (source.complete) ready();
  return () => {
    active = false;
    cancelAnimationFrame(request);
    source.removeEventListener("load", ready);
    source.removeEventListener("error", fail);
  };
}
