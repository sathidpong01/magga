"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { Portal } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

export default function AdminRowMenu({
  title,
  actions,
  disabled = false,
}: {
  title: string;
  disabled?: boolean;
  actions: {
    label: string;
    icon?: ReactNode;
    href?: string;
    newTab?: boolean;
    onClick?: () => void;
    danger?: boolean;
  }[];
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(
    null
  );
  const menuRef = useRef<HTMLDivElement | null>(null);
  const id = useId();

  const close = useCallback(
    (restoreFocus = true) => {
      const trigger = anchor;
      setAnchor(null);
      setPosition(null);
      if (restoreFocus) {
        requestAnimationFrame(() => {
          if (trigger?.isConnected) {
            trigger.focus({ preventScroll: true });
          }
        });
      }
    },
    [anchor]
  );

  // Measure trigger & position menu inside viewport
  useLayoutEffect(() => {
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const menuEl = menuRef.current;
    const menuWidth = menuEl?.offsetWidth || 200;
    const menuHeight = menuEl?.offsetHeight || actions.length * 44 + 12;
    const margin = 12;

    let left = rect.right - menuWidth;
    if (left < margin) left = margin;
    if (left + menuWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - menuWidth - margin);
    }

    let top = rect.bottom + 4;
    if (top + menuHeight > window.innerHeight - margin) {
      const above = rect.top - menuHeight - 4;
      top = above >= margin ? above : Math.max(margin, window.innerHeight - menuHeight - margin);
    }

    setPosition({ top, left });
  }, [anchor, actions.length]);

  // Focus first menuitem after open
  useEffect(() => {
    if (!anchor) return;
    queueMicrotask(() => {
      const el = menuRef.current;
      if (el?.isConnected) {
        el.querySelector<HTMLElement>('[role="menuitem"]')?.focus({
          preventScroll: true,
        });
      }
    });
  }, [anchor]);

  // Dismiss on outside click, Escape, scroll, or resize
  useEffect(() => {
    if (!anchor) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (menuRef.current?.contains(target) || anchor.contains(target)) return;
      close(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(true);
      }
    };

    const handleViewportChange = (event: Event) => {
      if (
        event.target instanceof Element &&
        event.target.closest('[role="menu"]')
      ) {
        return;
      }
      close(true);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [anchor, close]);

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  return (
    <>
      <button
        type="button"
        id={`${id}-trigger`}
        aria-label={`เพิ่มเติม ${title}`}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-controls={anchor ? `${id}-menu` : undefined}
        disabled={disabled}
        onClick={(event) => {
          if (anchor) close(false);
          else setAnchor(event.currentTarget);
        }}
        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-[#f4f4f5] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
      </button>

      {anchor && (
        <Portal>
          <div
            ref={menuRef}
            id={`${id}-menu`}
            role="menu"
            aria-labelledby={`${id}-trigger`}
            onKeyDown={handleMenuKeyDown}
            style={{
              position: "fixed",
              top: position?.top ?? -9999,
              left: position?.left ?? -9999,
              visibility: position ? "visible" : "hidden",
            }}
            className="z-[1400] max-h-[calc(100dvh-32px)] min-w-[180px] overflow-y-auto rounded-xl border border-white/[0.1] bg-[#1e1e22] p-1.5 text-[#f4f4f5] shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
          >
            {actions.map((action) =>
              action.href ? (
                <Link
                  key={action.label}
                  role="menuitem"
                  prefetch={false}
                  href={action.href}
                  target={action.newTab ? "_blank" : undefined}
                  rel={action.newTab ? "noopener noreferrer" : undefined}
                  onClick={() => close(false)}
                  className={cn(
                    "flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium no-underline outline-none transition",
                    action.danger
                      ? "text-[#f87171] hover:bg-red-500/12 focus:bg-red-500/12"
                      : "text-[#f4f4f5] hover:bg-white/[0.07] focus:bg-white/[0.07]"
                  )}
                >
                  {action.icon && (
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center [&_svg]:h-4 [&_svg]:w-4">
                      {action.icon}
                    </span>
                  )}
                  <span>{action.label}</span>
                </Link>
              ) : (
                <button
                  key={action.label}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    close(false);
                    action.onClick?.();
                  }}
                  className={cn(
                    "flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none transition",
                    action.danger
                      ? "text-[#f87171] hover:bg-red-500/12 focus:bg-red-500/12"
                      : "text-[#f4f4f5] hover:bg-white/[0.07] focus:bg-white/[0.07]"
                  )}
                >
                  {action.icon && (
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center [&_svg]:h-4 [&_svg]:w-4">
                      {action.icon}
                    </span>
                  )}
                  <span>{action.label}</span>
                </button>
              )
            )}
          </div>
        </Portal>
      )}
    </>
  );
}
