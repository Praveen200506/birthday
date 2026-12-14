"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { themes, resolveTheme, THEME_COOKIE, type KeepsakeTheme } from "@/lib/keepsakeTheme";

export default function ThemePicker({ initialTheme = "cherry" }: { initialTheme?: KeepsakeTheme }) {
  const [theme, setTheme] = useState(initialTheme);
  function changeTheme(value: string) {
    const next = resolveTheme(value);
    document.documentElement.dataset.theme = next;
    document.cookie = THEME_COOKIE + "=" + next + "; Path=/; Max-Age=31536000; SameSite=Lax" +
      (window.location.protocol === "https:" ? "; Secure" : "");
    setTheme(next);
  }
  return (
    <label className="theme-picker">
      <span className="theme-picker__swatch" aria-hidden="true" />
      <select aria-label="Website theme" value={theme} onChange={event => changeTheme(event.target.value)}>
        {themes.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
      <ChevronDown size={14} aria-hidden="true" className="theme-picker__chevron" />
    </label>
  );
}
