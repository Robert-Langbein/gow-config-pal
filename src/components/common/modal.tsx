"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export function Modal({
  title,
  description,
  children,
  isOpen,
  onClose,
  footer
}: Readonly<{
  title: string;
  description?: string;
  children: ReactNode;
  isOpen: boolean;
  onClose: () => void;
  footer?: ReactNode;
}>) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!isOpen) {
      return undefined;
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Close modal backdrop"
        className="fixed inset-0 bg-black/80 backdrop-blur-md"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-3xl my-auto rounded-[2rem] border border-white/10 bg-card/95 shadow-2xl shadow-black/50 backdrop-blur-3xl animate-in fade-in zoom-in-95 duration-200">
        <header className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-6 md:px-10">
          <div className="space-y-1.5 focus:outline-none" tabIndex={-1}>
            <h3 className="text-2xl font-black tracking-tight text-foreground/95 uppercase">{title}</h3>
            {description ? (
              <p className="max-w-2xl text-[13px] leading-relaxed text-muted-foreground/80 font-medium">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close modal"
            className="flex-shrink-0 rounded-2xl border border-white/10 bg-secondary/80 p-3 text-muted-foreground transition-all hover:text-foreground hover:bg-secondary active:scale-90"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>

        <div className="max-h-[70vh] overflow-y-auto px-6 py-8 md:px-10 scrollbar-hide">{children}</div>

        {footer ? (
          <footer className="flex flex-col-reverse gap-3 border-t border-white/10 px-6 py-6 md:flex-row md:items-center md:justify-end md:px-10">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body
  );
}
