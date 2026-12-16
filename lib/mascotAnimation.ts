export type PetState =
  | "idle"
  | "walking"
  | "running"
  | "curious"
  | "following"
  | "jumping"
  | "waving"
  | "sitting"
  | "sleeping"
  | "waking"
  | "rising"
  | "dragging";

type Frame = { column: number; row: number; duration: number };
type Animation = {
  sheet: "actions" | "locomotion";
  rows: number;
  frames: Frame[];
  loopFrom?: number;
};

const row = (index: number, durations: number[]): Frame[] =>
  durations.map((duration, column) => ({ column, row: index, duration }));
const walk = row(0, [110, 110, 110, 110, 110, 110]);
const run = row(1, [75, 75, 75, 75, 75, 75]);
const actionSheet = "actions";
const locomotionSheet = "locomotion";

export const petAnimations: Record<PetState, Animation> = {
  idle: { sheet: actionSheet, rows: 6, frames: row(0, [1500, 900, 90, 90, 110, 1400]), loopFrom: 0 },
  walking: { sheet: locomotionSheet, rows: 2, frames: walk, loopFrom: 0 },
  running: { sheet: locomotionSheet, rows: 2, frames: run, loopFrom: 0 },
  following: { sheet: locomotionSheet, rows: 2, frames: run, loopFrom: 0 },
  jumping: {
    sheet: actionSheet,
    rows: 6,
    frames: [...row(1, [80, 100, 100, 190, 120, 140]), { row: 1, column: 0, duration: 100 }],
  },
  waving: {
    sheet: actionSheet,
    rows: 6,
    frames: row(5, [130, 130, 140, 140, 140, 160]),
    loopFrom: 2,
  },
  sitting: { sheet: actionSheet, rows: 6, frames: row(2, [120, 120, 140, 160, 1400, 1400]), loopFrom: 4 },
  sleeping: {
    sheet: actionSheet,
    rows: 6,
    frames: [...row(2, [100, 100, 100, 100, 100, 100]), ...row(3, [250, 450, 300, 350, 1500, 1500])],
    loopFrom: 10,
  },
  waking: {
    sheet: actionSheet,
    rows: 6,
    frames: [
      ...[4, 3, 2, 0].map((column) => ({ row: 3, column, duration: 180 })),
      ...[5, 4, 3, 2, 1, 0].map((column) => ({ row: 2, column, duration: 140 })),
    ],
  },
  curious: { sheet: actionSheet, rows: 6, frames: row(4, [250, 250, 300, 700, 350, 350]) },
  rising: {
    sheet: actionSheet,
    rows: 6,
    frames: [5, 4, 3, 2, 1, 0].map((column) => ({ row: 2, column, duration: 140 })),
  },
  dragging: {
    sheet: actionSheet,
    rows: 6,
    frames: [
      { row: 1, column: 3, duration: 220 },
      { row: 1, column: 4, duration: 220 },
    ],
    loopFrom: 0,
  },
};

export function getPetFrame(state: PetState, elapsed: number, reducedMotion = false): Frame {
  const animation = petAnimations[state];
  const frames = animation.frames;
  if (reducedMotion) {
    if (state === "waving") return frames[2];
    return ["sleeping", "sitting", "waking", "rising"].includes(state) ? frames[frames.length - 1] : frames[0];
  }

  const duration = frames.reduce((sum, frame) => sum + frame.duration, 0);
  let time = Math.max(0, elapsed);
  let start = 0;
  if (time >= duration) {
    if (animation.loopFrom === undefined) return frames[frames.length - 1];
    start = animation.loopFrom;
    const loopDuration = frames.slice(start).reduce((sum, frame) => sum + frame.duration, 0);
    time = (time - duration) % loopDuration;
  }
  for (let index = start; index < frames.length; index++) {
    if (time < frames[index].duration) return frames[index];
    time -= frames[index].duration;
  }
  return frames[frames.length - 1];
}
