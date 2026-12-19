"use client";
import { useEffect, useRef, type ReactNode, type KeyboardEvent } from "react";

export default function KeepsakeDialog({ children, className, label, onClose, onKeyDown }: {
  children: ReactNode; className: string; label: string; onClose: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLDialogElement>) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    element.showModal();
    element.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog ref={dialog} tabIndex={-1} className={className + " keepsake-dialog"} aria-label={label}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      onKeyDown={onKeyDown}>
      {children}
    </dialog>
  );
}
