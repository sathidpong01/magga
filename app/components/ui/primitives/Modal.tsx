"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Portal } from "./Portal";
import { cn } from "@/lib/cn";

export function Modal({
  open,
  onClose,
  title,
  ariaLabel,
  maxWidth = "md",
  disableBackdropClose = false,
  className,
  children,
}: {
  open: boolean;
  onClose?: () => void;
  title?: ReactNode;
  ariaLabel?: string;
  maxWidth?: "xs" | "sm" | "md" | "lg" | "xl";
  disableBackdropClose?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !disableBackdropClose && onClose) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, disableBackdropClose, onClose]);

  if (!open) return null;

  const widthClass = {
    xs: "max-w-[400px]",
    sm: "max-w-[540px]",
    md: "max-w-[720px]",
    lg: "max-w-[960px]",
    xl: "max-w-[1140px]",
  }[maxWidth];

  return (
    <Portal>
      <div
        role="presentation"
        className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !disableBackdropClose && onClose) {
            onClose();
          }
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={typeof title === "string" ? title : ariaLabel}
          className={cn(
            "relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#1e1e22] text-magga-text shadow-2xl",
            widthClass,
            className
          )}
        >
          {title ? (
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="text-lg font-bold text-magga-text">{title}</div>
              {onClose && !disableBackdropClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="ปิดหน้าต่าง"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-magga-text-secondary transition hover:bg-white/[0.08] hover:text-magga-text"
                >
                  ×
                </button>
              ) : null}
            </div>
          ) : null}
          <div className="overflow-y-auto">{children}</div>
        </div>
      </div>
    </Portal>
  );
}
