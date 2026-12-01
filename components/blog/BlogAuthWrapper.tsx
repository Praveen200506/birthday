"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import GardenBlogLock from "./GardenBlogLock";

interface BlogAuthWrapperProps {
  children: React.ReactNode;
}

export default function BlogAuthWrapper({ children }: BlogAuthWrapperProps) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/blog/auth")
      .then((res) => res.json())
      .then((data) => {
        if (active) setIsAuthenticated(Boolean(data?.authenticated));
      })
      .catch(() => {
        if (active) setIsAuthenticated(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isAuthenticated === null) {
    return (
      <div className="journal-lock" role="status">
        <p>Opening the journal…</p>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {!isAuthenticated ? (
        <GardenBlogLock onUnlock={() => setIsAuthenticated(true)} />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
