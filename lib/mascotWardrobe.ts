import type { PetState } from "./mascotAnimation";

export const MASCOT_COOKIE = "keepsake_mascot";
export const mascotOutfits = [
  { id: "classic", label: "Classic", note: "Original navy sweater and jeans", src: null },
  { id: "cherry", label: "Cherry", note: "Red saree and rose", src: "/pet/outfits/cherry.webp" },
  { id: "marigold", label: "Marigold", note: "Blue embroidery and yellow dupatta", src: "/pet/outfits/marigold.webp" },
  { id: "lavender", label: "Lavender", note: "Lilac cardigan and denim", src: "/pet/outfits/lavender.webp" },
  { id: "velvet", label: "Velvet", note: "Wine-coloured party dress", src: "/pet/outfits/velvet.webp" },
] as const;
export type MascotOutfit = typeof mascotOutfits[number]["id"];
export function resolveMascot(value?: string | null): MascotOutfit {
  return mascotOutfits.find(outfit => outfit.id === value)?.id ?? "classic";
}
export function getMascotOutfit(id: MascotOutfit) {
  return mascotOutfits.find(outfit => outfit.id === id) ?? mascotOutfits[0];
}

export type OutfitPose = { angle: number; scaleX: number; scaleY: number; lift: number };
const neutral: OutfitPose = { angle: 0, scaleX: 1, scaleY: 1, lift: 0 };
const smooth = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
const sitting: OutfitPose = { angle: .07, scaleX: 1.02, scaleY: .78, lift: 0 };
const sleeping: OutfitPose = { angle: -1.47, scaleX: .99, scaleY: .91, lift: 0 };
function mix(a: OutfitPose, b: OutfitPose, t: number): OutfitPose {
  return {
    angle: a.angle + (b.angle - a.angle) * t,
    scaleX: a.scaleX + (b.scaleX - a.scaleX) * t,
    scaleY: a.scaleY + (b.scaleY - a.scaleY) * t,
    lift: a.lift + (b.lift - a.lift) * t,
  };
}

// The approved alternative artwork is a standing cutout. These are whole-body
// transform animations, not replacements for the classic articulated sprite frames.
export function getOutfitPose(state: PetState, elapsed: number, reducedMotion = false): OutfitPose {
  const t = Math.max(0, Number.isFinite(elapsed) ? elapsed : 0);
  if (reducedMotion) {
    if (state === "sleeping") return sleeping;
    if (state === "sitting") return sitting;
    return neutral;
  }
  switch (state) {
    case "idle": return { ...neutral, scaleY: 1 + .007 * Math.sin(t / 480), angle: .012 * Math.sin(t / 650) };
    case "walking":
    case "running":
    case "following": {
      const running = state !== "walking";
      const cycle = t / (running ? 450 : 660) * 2 * Math.PI;
      return { angle: (running ? .09 : .025) + Math.sin(cycle) * .045, scaleX: 1, scaleY: 1 - .018 * Math.cos(cycle * 2), lift: Math.abs(Math.sin(cycle)) * (running ? 9 : 4) };
    }
    case "jumping": {
      const phase = Math.min(1, t / 850);
      const air = Math.sin(Math.PI * phase);
      return { angle: .035 * Math.sin(phase * 2 * Math.PI), scaleX: 1 - .035 * air, scaleY: 1 + .025 * air, lift: 28 * air };
    }
    case "curious": return { ...neutral, angle: .09 * Math.sin(Math.PI * Math.min(t / 2200, 1)) };
    case "sitting": return mix(neutral, sitting, smooth(t / 700));
    case "sleeping": {
      const rest = mix(neutral, sleeping, smooth(t / 1000));
      return { ...rest, scaleY: rest.scaleY + .006 * Math.sin(t / 520) };
    }
    case "waking": return mix(sleeping, neutral, smooth(t / 1600));
    case "rising": return mix(sitting, neutral, smooth(t / 850));
    case "dragging": return { angle: .075 * Math.sin(t / 150), scaleX: .98, scaleY: 1.015, lift: 6 };
  }
}
