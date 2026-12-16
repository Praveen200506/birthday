"use client";

import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Sparkles } from "lucide-react";

export default function GardenLockScreen() {
  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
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
      window.setTimeout(() => window.location.replace("/"), 550);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to unlock. Try again.");
      setCode("");
      setPending(false);
    }
  };

  return (
    <div className="garden-lock">
      <div className="garden-lock__art" aria-hidden="true">
        <div className="ambient-layer">
          <div className="ambient-bloom ambient-bloom--lavender" />
          <div className="ambient-bloom ambient-bloom--blush" />
          <Sparkles className="ambient-sparkle ambient-sparkle--one" size={18} />
          <Sparkles className="ambient-sparkle ambient-sparkle--two" size={14} />
        </div>
        <span>S</span>
        <p className="invitation-art__caption">A little piece of forever.</p>
      </div>
      <div className="garden-lock__content">
        <span className="garden-lock__icon" aria-hidden="true">
          <LockKeyhole size={19} />
        </span>
        <p className="garden-kicker">An invitation for you</p>
        <h1>{unlocked ? "Welcome in." : "A little world awaits."}</h1>
        <p className="garden-lock__intro">
          {unlocked
            ? "Your birthday keepsake is opening."
            : "Enter your private access code to open your birthday keepsake."}
        </p>
        {!unlocked && (
          <form onSubmit={handleSubmit} className="garden-lock__form">
            <label htmlFor="birthday-code">Access code</label>
            <div className="garden-lock__input-row">
              <input
                id="birthday-code"
                type={showCode ? "text" : "password"}
                autoComplete="current-password"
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
              <button
                type="button"
                className="access-code__visibility"
                onClick={() => setShowCode((value) => !value)}
                aria-label={showCode ? "Hide access code" : "Show access code"}
                aria-pressed={showCode}
              >
                {showCode ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <button className="garden-button invitation-submit" type="submit" disabled={pending || !code.trim()}>
              {pending ? "Opening your keepsake…" : "Open your keepsake"} <ArrowRight size={18} />
            </button>
            {error && (
              <p id="birthday-code-error" role="alert" className="garden-lock__error">
                {error}
              </p>
            )}
          </form>
        )}
        <p className="garden-lock__footnote">Made with care, for Sharmila.</p>
      </div>
    </div>
  );
}
