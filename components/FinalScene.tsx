"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import KeepsakeDialog from "./KeepsakeDialog";

const FinalScene = () => {
  const [show, setShow] = useState(false);
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const trigger = () => setShow(true);
    window.addEventListener("final-scene", trigger);
    return () => window.removeEventListener("final-scene", trigger);
  }, []);

  if (!show) return null;

  return (
    <KeepsakeDialog className="keepsake-finale" label="Final birthday message" onClose={() => setShow(false)}>
      <motion.div
        className="max-w-2xl px-4 text-center sm:px-6"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReducedMotion ? { duration: 0 } : { delay: 0.5, duration: 1 }}
      >
        <p className="font-display text-3xl leading-relaxed sm:text-5xl">
          Some people become memories.
          <br />
          <span className="keepsake-finale__accent">You became my favorite story.</span>
        </p>

        <motion.button
          type="button"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={prefersReducedMotion ? { duration: 0 } : { delay: 1.5, duration: 0.5 }}
          onClick={() => {
            setShow(false);
            router.push("/");
          }}
          className="mt-10 rounded-full border border-current px-6 py-3 text-base font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          Back to the homepage
        </motion.button>
      </motion.div>
    </KeepsakeDialog>
  );
};

export default FinalScene;
