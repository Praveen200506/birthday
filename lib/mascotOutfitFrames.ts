import type { PetState } from "./mascotAnimation";

type Frame = readonly [index: number, duration: number];
type Sequence = { frames: readonly Frame[]; loopFrom?: number; still: number };

export const outfitAnimations: Record<PetState, Sequence> = {
  idle: { frames: [[0, 3600], [6, 400], [0, 1800]], loopFrom: 0, still: 0 },
  walking: { frames: [[1, 160], [2, 160]], loopFrom: 0, still: 1 },
  running: { frames: [[3, 115], [4, 115]], loopFrom: 0, still: 3 },
  following: { frames: [[3, 140], [4, 140], [5, 140]], loopFrom: 0, still: 5 },
  curious: { frames: [[0, 250], [6, 1500], [5, 350]], still: 6 },
  jumping: { frames: [[0, 110], [3, 100], [7, 370], [4, 110], [0, 160]], still: 0 },
  waving: { frames: [[0, 120], [5, 520], [0, 180], [5, 520]], loopFrom: 1, still: 5 },
  sitting: { frames: [[0, 200], [10, 260], [8, 1500]], loopFrom: 2, still: 8 },
  sleeping: { frames: [[8, 250], [10, 300], [9, 1500]], loopFrom: 2, still: 9 },
  waking: { frames: [[9, 350], [10, 500], [8, 350], [0, 400]], still: 0 },
  rising: { frames: [[8, 250], [10, 250], [0, 350]], still: 0 },
  dragging: { frames: [[11, 700]], loopFrom: 0, still: 11 },
};

export function getOutfitFrame(state: PetState, elapsed: number, reducedMotion = false): number {
  const { frames, loopFrom, still } = outfitAnimations[state];
  if (reducedMotion) return still;
  let t = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  const total = frames.reduce((sum, [, ms]) => sum + ms, 0);
  let start = 0;
  if (t >= total) {
    if (loopFrom === undefined) return frames[frames.length - 1][0];
    start = loopFrom;
    t = (t - total) % frames.slice(start).reduce((sum, [, ms]) => sum + ms, 0);
  }
  for (const [frame, ms] of frames.slice(start)) {
    if (t < ms) return frame;
    t -= ms;
  }
  return frames[frames.length - 1][0];
}
