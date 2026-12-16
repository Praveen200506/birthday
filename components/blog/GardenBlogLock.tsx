"use client";

import { useState } from "react";
import { ArrowRight, BookOpen } from "lucide-react";

export default function GardenBlogLock({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unlock = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pin.length !== 4 || loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/blog/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "That PIN did not match.");
      onUnlock();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The journal could not be opened.");
      setPin("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="journal-lock">
      <div className="journal-lock__inner">
        <BookOpen size={24} aria-hidden="true" />
        <p className="garden-kicker">A private space</p>
        <h1>Open the journal.</h1>
        <p>Enter the 4-digit journal PIN to read the stories inside.</p>
        <form onSubmit={unlock}>
          <label htmlFor="journal-pin">Journal PIN</label>
          <div>
            <input
              id="journal-pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={pin}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, ""));
                setError(null);
              }}
              placeholder="••••"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "journal-pin-error" : undefined}
              autoFocus
            />
            <button type="submit" disabled={loading || pin.length !== 4} aria-label="Open journal">
              <ArrowRight size={19} />
            </button>
          </div>
          {error && (
            <p id="journal-pin-error" role="alert" className="journal-lock__error">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
