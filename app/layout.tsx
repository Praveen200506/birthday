import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Nunito_Sans } from "next/font/google";
import { cookies } from "next/headers";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import CompanionWardrobe from "@/components/CompanionWardrobe";
import FinalScene from "@/components/FinalScene";
import GardenLockScreen from "@/components/GardenLockScreen";
import GardenNavbar from "@/components/GardenNavbar";
import RoamingMascot from "@/components/RoamingMascot";
import VisitorTracker from "@/components/VisitorTracker";
import { birthdayConfig } from "@/data/birthdayConfig";
import { MASCOT_COOKIE, resolveMascot } from "@/lib/mascotWardrobe";
import { SITE_SESSION_COOKIE, verifySiteSession } from "@/lib/siteAuth";
import "./globals.css";
import "./experience.css";

const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  display: "swap",
});

const nunito = Nunito_Sans({
  variable: "--font-nunito",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const jar = await cookies();
  const unlocked = verifySiteSession(jar.get(SITE_SESSION_COOKIE)?.value);

  if (!unlocked) {
    return {
      title: "Private Keepsake",
      description: "Enter the passcode to open.",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: birthdayConfig.site.title,
    description: birthdayConfig.site.description,
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: birthdayConfig.site.themeColor,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jar = await cookies();
  const unlocked = verifySiteSession(jar.get(SITE_SESSION_COOKIE)?.value);
  const outfit = resolveMascot(jar.get(MASCOT_COOKIE)?.value);

  return (
    <html lang="en" className="h-full w-full">
      <body
        className={`${bodoni.variable} ${nunito.variable} min-h-[100dvh] w-full max-w-full font-sans antialiased`}
      >
        {unlocked ? (
          <CompanionWardrobe initialOutfit={outfit}>
            <VisitorTracker />
            <Analytics />
            <SpeedInsights />
            <FinalScene />
            <RoamingMascot />
            <a href="#page-content" className="skip-link">
              Skip to content
            </a>
            <GardenNavbar />
            <div id="page-content" tabIndex={-1} className="keepsake-content relative w-full">
              {children}
            </div>
          </CompanionWardrobe>
        ) : (
          <GardenLockScreen />
        )}
      </body>
    </html>
  );
}
