export const MASCOT_COOKIE = "keepsake_mascot";
export const mascotOutfits = [
  { id: "classic", label: "Classic", note: "Original navy sweater and jeans" },
  { id: "lavender", label: "Lavender", note: "Lilac cardigan and denim" },
  { id: "cherry", label: "Cherry", note: "Red saree and rose" },
  { id: "marigold", label: "Marigold", note: "Blue embroidery and yellow dupatta" },
  { id: "velvet", label: "Velvet", note: "Wine-coloured party dress" },
] as const;

export type MascotOutfit = (typeof mascotOutfits)[number]["id"];

export function resolveMascot(value?: string | null): MascotOutfit {
  return mascotOutfits.find((outfit) => outfit.id === value)?.id ?? "classic";
}

export function getMascotOutfit(id: MascotOutfit) {
  return mascotOutfits.find((outfit) => outfit.id === id) ?? mascotOutfits[0];
}
