"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { useState } from "react";
import { birthdayConfig } from "@/data/birthdayConfig";
import type { KeepsakeTheme } from "@/lib/keepsakeTheme";
import ThemePicker from "./ThemePicker";
import GardenAudioPlayer from "./GardenAudioPlayer";

export default function GardenNavbar({ initialTheme = "cherry" }: { initialTheme?: KeepsakeTheme }) {
  const pathname = usePathname();
  const [locking, setLocking] = useState(false);
  const [error, setError] = useState("");
  async function lock() {
    if (locking) return;
    setLocking(true);
    setError("");
    try {
      const response = await fetch("/api/site-auth", { method: "DELETE" });
      if (!response.ok) throw new Error("Unable to lock.");
      window.location.replace("/unlock");
    } catch {
      setError("Unable to lock. Try again.");
      setLocking(false);
    }
  }
  return (
    <header className="site-nav">
      <div className="site-nav__inner">
        <Link href="/" className="site-nav__brand" aria-label="Birthday home">
          <span className="site-nav__monogram" aria-hidden="true">S</span>
          <span className="site-nav__brand-name">Sharmila&apos;s day<span className="site-nav__brand-small">A birthday keepsake</span></span>
        </Link>
        <nav className="site-nav__links" aria-label="Main navigation">
          {birthdayConfig.navigation.map(item => {
            const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
            return <Link key={item.href} href={item.href} className="site-nav__link" aria-current={active ? "page" : undefined}>{item.label === "Blog" ? "Journal" : item.label}</Link>;
          })}
          <a href="https://sharmilakuna3001.vercel.app" className="site-nav__link site-nav__link--legacy">Old website</a>
        </nav>
        <div className="site-nav__actions">
          <ThemePicker initialTheme={initialTheme} />
          <GardenAudioPlayer />
          <button type="button" className="site-nav__lock" onClick={lock} disabled={locking} aria-label="Lock website" title="Lock website"><LockKeyhole size={17} aria-hidden="true" /></button>
        </div>
      </div>
      {error && <p role="alert" className="site-nav__error">{error}</p>}
    </header>
  );
}
