export const themes = [
  { id: "cherry", label: "Cherry" },
  { id: "marigold", label: "Marigold" },
  { id: "amethyst", label: "Lavender" },
  { id: "velvet", label: "Velvet" },
] as const;
export type KeepsakeTheme = typeof themes[number]["id"];
export const THEME_COOKIE = "keepsake_theme";
export function resolveTheme(value?: string | null): KeepsakeTheme {
  // Preserve preferences from the earlier draft without storing obsolete IDs.
  switch (value) {
    case "rose": return "cherry";
    case "botanical":
    case "lagoon": return "marigold";
    case "cobalt": return "amethyst";
    case "heirloom": return "cherry";
    case "midnight": return "velvet";
    default: return themes.find(theme => theme.id === value)?.id ?? "cherry";
  }
}
