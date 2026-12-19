"use client";

import { useState, useEffect } from "react";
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

  return !isAuthenticated ? (
    <GardenBlogLock onUnlock={() => setIsAuthenticated(true)} />
  ) : (
    <div className="ks-panel-enter">{children}</div>
  );
}
