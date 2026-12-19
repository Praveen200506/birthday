"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import KeepsakeDialog from "./KeepsakeDialog";

const FinalScene = () => {
  const [show, setShow] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const trigger = () => setShow(true);
    window.addEventListener("final-scene", trigger);
    return () => window.removeEventListener("final-scene", trigger);
  }, []);

  if (!show) return null;

  return (
    <KeepsakeDialog
      className="keepsake-finale"
      label="Final birthday message"
      onClose={() => setShow(false)}
    >
      <div className="keepsake-finale__inner max-w-2xl px-4 text-center sm:px-6">
        <p className="font-display text-3xl leading-relaxed sm:text-5xl">
          Some people become memories.
          <br />
          <span className="keepsake-finale__accent">You became my favorite story.</span>
        </p>

        <button
          type="button"
          onClick={() => {
            setShow(false);
            router.push("/");
          }}
          className="keepsake-finale__cta mt-10 rounded-full border border-current px-6 py-3 text-base font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          Back to the homepage
        </button>
      </div>
    </KeepsakeDialog>
  );
};

export default FinalScene;
