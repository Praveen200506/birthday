"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import CompanionSprite from "./CompanionSprite";
import KeepsakeDialog from "./KeepsakeDialog";
import { MASCOT_COOKIE, mascotOutfits, resolveMascot, type MascotOutfit } from "@/lib/mascotWardrobe";

type WardrobeContext = { outfit: MascotOutfit; open: boolean; openWardrobe: () => void };
const Context = createContext<WardrobeContext | null>(null);
export function useCompanionWardrobe() { return useContext(Context); }

export default function CompanionWardrobe({ initialOutfit, children }: { initialOutfit: MascotOutfit; children: ReactNode }) {
  const [outfit, setOutfit] = useState(initialOutfit);
  const [open, setOpen] = useState(false);
  const previewTravelling = useRef(false);
  useEffect(() => {
    document.cookie = MASCOT_COOKIE + "=" + outfit + "; Path=/; Max-Age=31536000; SameSite=Lax" +
      (window.location.protocol === "https:" ? "; Secure" : "");
  }, [outfit]);
  return (
    <Context.Provider value={{ outfit, open, openWardrobe: () => setOpen(true) }}>
      {children}
      {open && <KeepsakeDialog className="companion-wardrobe" label="Choose your companion" onClose={() => setOpen(false)}>
        <div className="companion-wardrobe__panel">
          <header className="companion-wardrobe__header">
            <div><p className="garden-kicker">Nandhuuuu’s wardrobe</p><h2>Choose your companion.</h2><p>Pick any look. Your choice stays with you across the website.</p></div>
            <button type="button" className="companion-wardrobe__close" onClick={() => setOpen(false)} aria-label="Close wardrobe"><X size={21} /></button>
          </header>
          <div className="companion-wardrobe__grid" role="group" aria-label="Mascot outfits">
            {mascotOutfits.map(option => (
              <button type="button" key={option.id} className="companion-outfit" aria-pressed={outfit === option.id} onClick={() => setOutfit(resolveMascot(option.id))}>
                <span className="companion-outfit__art">
                  <CompanionSprite outfit={option.id} state="idle" facingLeft={false} reducedMotion travelling={previewTravelling} />
                  {outfit === option.id && <span className="companion-outfit__check"><Check size={15} aria-hidden="true" /></span>}
                </span>
                <strong>{option.label}</strong><small>{option.note}</small>
              </button>
            ))}
          </div>
          <footer className="companion-wardrobe__footer"><p role="status">{mascotOutfits.find(option => option.id === outfit)?.label} selected</p><button type="button" className="garden-button" onClick={() => setOpen(false)}>Done <Check size={18} /></button></footer>
        </div>
      </KeepsakeDialog>}
    </Context.Provider>
  );
}
