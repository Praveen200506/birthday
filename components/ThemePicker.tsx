"use client";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Shirt } from "lucide-react";
import { themes, resolveTheme, THEME_COOKIE, type KeepsakeTheme } from "@/lib/keepsakeTheme";

import { useCompanionWardrobe } from "./CompanionWardrobe";
import { getMascotOutfit } from "@/lib/mascotWardrobe";

const samples: Record<KeepsakeTheme, { colors: string[]; note: string }> = {
  cherry: { colors: ["#fffcf8","#f5bbc9","#b31a39"], note: "Cherry red and warm ivory" },
  marigold: { colors: ["#fffdf8","#f6d87a","#9a6500"], note: "Soft golden candlelight" },
  amethyst: { colors: ["#fdfaff","#c9a8f1","#7c59b3"], note: "Airy lavender and lilac" },
  velvet: { colors: ["#19151d","#6a2145","#ff9dad"], note: "Midnight plum and blush" },
};
export default function ThemePicker({ initialTheme = "cherry" }: { initialTheme?: KeepsakeTheme }) {
  const [theme, setTheme] = useState(initialTheme);
  const wardrobe = useCompanionWardrobe();
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !details.current?.contains(event.target)) {
        details.current?.removeAttribute("open");
      }
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.cookie = THEME_COOKIE + "=" + theme + "; Path=/; Max-Age=31536000; SameSite=Lax" +
      (window.location.protocol === "https:" ? "; Secure" : "");
  }, [theme]);
  function changeTheme(value: KeepsakeTheme) {
    setTheme(resolveTheme(value));
    details.current?.removeAttribute("open");
    details.current?.querySelector("summary")?.focus();
  }
  return (
    <details ref={details} className="theme-menu" onKeyDown={event => {
      if (event.key === "Escape") {
        details.current?.removeAttribute("open");
        details.current?.querySelector("summary")?.focus();
      }
    }}>
      <summary className="theme-picker" aria-label={"Appearance: " + themes.find(option => option.id === theme)?.label}>
        <span className="theme-picker__swatch" aria-hidden="true" />
        <span className="theme-menu__current">{themes.find(option => option.id === theme)?.label}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <div className="theme-menu__panel">
        <p className="theme-menu__heading">Make it yours</p>
        <p className="theme-menu__hint">Choose an atmosphere for every page.</p>
        <div className="theme-menu__options">
          {themes.map(option => (
            <button type="button" key={option.id} className="theme-menu__option" aria-pressed={theme === option.id} onClick={() => changeTheme(option.id)}>
              <span className="theme-menu__colors" aria-hidden="true">{samples[option.id].colors.map(color => <span key={color} style={{backgroundColor: color}} />)}</span>
              <span><strong>{option.label}</strong><small>{samples[option.id].note}</small></span>
              {theme === option.id && <Check size={17} aria-hidden="true" />}
            </button>
          ))}
        </div>
        {wardrobe && <button type="button" className="theme-menu__wardrobe" onClick={() => {
          details.current?.removeAttribute("open");
          details.current?.querySelector("summary")?.focus();
          wardrobe.openWardrobe();
        }}><Shirt size={20} aria-hidden="true" /><span><strong>Choose mascot</strong><small>{getMascotOutfit(wardrobe.outfit).label} selected</small></span><ChevronDown size={15} aria-hidden="true" /></button>}
      </div>
    </details>
  );
}
