"use client";

import { useState } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";

export default function GardenLockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (code === "1910") {
      setUnlocked(true);
      window.setTimeout(onUnlock, 550);
      return;
    }
    setError(true);
    setCode("");
  };

  return (
    <div className="garden-lock">
      <div className="garden-lock__art" aria-hidden="true"><span>S</span></div>
      <div className="garden-lock__content">
        <span className="garden-lock__icon"><LockKeyhole size={19} /></span>
        <p className="garden-kicker">An invitation for you</p>
        <h1>{unlocked ? "Welcome in." : "A little world awaits."}</h1>
        <p className="garden-lock__intro">{unlocked ? "Your birthday keepsake is opening." : "Enter the special date to open your birthday keepsake."}</p>
        {!unlocked && (
          <form onSubmit={handleSubmit} className="garden-lock__form">
            <label htmlFor="birthday-code">Special date <span>DDMM</span></label>
            <div className="garden-lock__input-row">
              <input id="birthday-code" type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={code} onChange={(event) => { setCode(event.target.value.replace(/\D/g, "")); setError(false); }} placeholder="••••" autoFocus aria-invalid={error} aria-describedby={error ? "birthday-code-error" : undefined} />
              <button type="submit" aria-label="Open birthday keepsake"><ArrowRight size={20} /></button>
            </div>
            {error && <p id="birthday-code-error" role="alert" className="garden-lock__error">That date did not match. Try again.</p>}
          </form>
        )}
        <p className="garden-lock__footnote">Made with care, for Sharmila.</p>
      </div>
    </div>
  );
}
