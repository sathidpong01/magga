"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Portal } from "./Portal";
import { cn } from "@/lib/cn";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({
  open,
  onClose,
  title,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  maxWidth = "md",
  disableBackdropClose = false,
  className,
  children,
}: {
  open: boolean;
  onClose?: () => void;
  title?: ReactNode;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  maxWidth?: "xs" | "sm" | "md" | "lg" | "xl";
  disableBackdropClose?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    document.body.style.overflow = "hidden";

    const focusFrame = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel || panel.contains(document.activeElement)) return;
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      );
      (focusables[0] ?? panel).focus({ preventScroll: true });
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !disableBackdropClose && onClose) {
        onClose();
        return;
      }
      if (event.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      if (opener?.isConnected) {
        opener.focus({ preventScroll: true });
      }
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
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-label={title || ariaLabelledBy ? undefined : ariaLabel}
          className={cn(
            "relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-[14px] border border-magga-border bg-magga-surface text-magga-text shadow-magga-popover focus:outline-none",
            widthClass,
            className
          )}
        >
          {title ? (
            <div className="flex items-center justify-between gap-3 border-b border-magga-border px-5 py-4">
              <h2
                id={titleId}
                className="text-lg font-bold leading-[1.35] text-magga-text"
              >
                {title}
              </h2>
              {onClose && !disableBackdropClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="ปิดหน้าต่าง"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-magga-text-secondary transition hover:bg-white/[0.08] hover:text-magga-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
                >
                  <X aria-hidden="true" className="h-5 w-5" />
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
