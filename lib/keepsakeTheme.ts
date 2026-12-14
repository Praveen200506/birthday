export const themes = [
  { id: "rose", label: "Rose" },
  { id: "botanical", label: "Botanical" },
  { id: "heirloom", label: "Heirloom" },
  { id: "midnight", label: "Midnight" },
] as const;
export type KeepsakeTheme = typeof themes[number]["id"];
export const THEME_COOKIE = "keepsake_theme";
export function resolveTheme(value?: string | null): KeepsakeTheme {
  return themes.find(theme => theme.id === value)?.id ?? "rose";
}
