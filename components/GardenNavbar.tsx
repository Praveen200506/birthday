"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { birthdayConfig } from "@/data/birthdayConfig";

export default function GardenNavbar() {
  const pathname = usePathname();

  return (
    <nav className="site-nav" aria-label="Main navigation">
      <div className="site-nav__inner">
        <Link href="/" className="site-nav__brand" aria-label="Birthday home">
          <span className="site-nav__monogram">S</span>
          <span className="site-nav__brand-name">Sharmila&apos;s day <span className="site-nav__brand-small">A birthday keepsake</span></span>
        </Link>
        <div className="site-nav__links">
          {birthdayConfig.navigation.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className="site-nav__link" aria-current={active ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
          <button type="button" className="site-nav__link" onClick={async () => {
            const response = await fetch("/api/site-auth", { method: "DELETE" });
            if (response.ok) window.location.replace("/unlock");
          }}>Lock</button>
          <a className="site-nav__link site-nav__link--first-site" href="https://sharmilakuna3001.vercel.app/">
            Visit the first website
          </a>
        </div>
        <Link href="/surprise" className="site-nav__wish">Make a wish ↗</Link>
      </div>
    </nav>
  );
}
