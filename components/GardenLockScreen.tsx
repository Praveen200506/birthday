"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { birthdayConfig } from "@/data/birthdayConfig";
import { getSafeRedirectPath } from "@/lib/requestSecurity";

export default function GardenLockScreen() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/site-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to unlock.");
      setUnlocked(true);
      const next = new URLSearchParams(window.location.search).get("next");
      window.setTimeout(() => window.location.replace(getSafeRedirectPath(next)), 500);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to unlock. Try again.");
      setCode("");
      setPending(false);
    }
  };

  return (
    <div className="garden-lock">
      {/* Lightly blurred hero page backdrop visible through the transparent glass card */}
      <div className="garden-lock__backdrop" aria-hidden="true">
        <div className="ambient-bloom ambient-bloom--lavender" />
        <div className="ambient-bloom ambient-bloom--blush" />
        <Sparkles className="ambient-sparkle ambient-sparkle--one" size={20} />
        <Sparkles className="ambient-sparkle ambient-sparkle--two" size={16} />
        <Sparkles className="ambient-sparkle ambient-sparkle--three" size={18} />

        <div className="garden-lock__hero-preview">
          <div className="garden-lock__hero-copy">
            <p className="garden-kicker">{birthdayConfig.person.eyebrow}</p>
            <p className="garden-hero__title">
              Happy birthday, <em>Sharmila.</em>
            </p>
            <p className="garden-hero__description">{birthdayConfig.person.intro}</p>
            <div className="garden-lock__hero-cta">
              <span className="garden-button">Explore the photographs</span>
            </div>
          </div>
          <div className="garden-hero__visual">
            <div className="garden-hero__portrait">
              <Image
                src="/portrait-garden.png"
                alt=""
                fill
                priority
                sizes="(max-width: 768px) 85vw, 500px"
                className="garden-hero__photo"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="garden-lock__stage">
        <div className="garden-lock__card">
          <h1>{unlocked ? "Welcome in." : "A little world awaits for you."}</h1>

          {!unlocked && (
            <form onSubmit={handleSubmit} className="garden-lock__form">
              <input
                id="birthday-code"
                type="password"
                autoComplete="current-password"
                aria-label="Passcode"
                maxLength={128}
                required
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setError("");
                }}
                placeholder="••••"
                autoFocus
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "birthday-code-error" : undefined}
              />
              <button className="garden-button invitation-submit" type="submit" disabled={pending || !code.trim()}>
                {pending ? "Opening…" : "Login"} <ArrowRight size={17} />
              </button>
              {error && (
                <p id="birthday-code-error" role="alert" className="garden-lock__error">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>

        <p className="garden-lock__footnote">Made with care, for Sharmila.</p>
      </div>
    </div>
  );
}
