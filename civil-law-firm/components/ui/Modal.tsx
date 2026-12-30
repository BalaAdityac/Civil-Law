"use client";

import * as React from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose?: () => void;
  title: string;
  description?: string;
  dismissible?: boolean;
  children: React.ReactNode;
}

export default function Modal({
  open,
  onClose,
  title,
  description,
  dismissible = true,
  children,
}: ModalProps) {
  const titleId = React.useId();

  React.useEffect(() => {
    if (!open || !dismissible || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, dismissible, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="relative w-full max-w-lg border border-hairline bg-surface p-6 text-chalk sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="font-serif text-2xl text-chalk">
              {title}
            </h2>
            {description && (
              <p className="mt-2 text-sm leading-relaxed text-stone">{description}</p>
            )}
          </div>
          {dismissible && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="p-1 text-stone transition-colors hover:text-chalk"
            >
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          )}
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
