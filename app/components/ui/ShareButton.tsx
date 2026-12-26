"use client";

import { useState, useCallback, useId, useEffect, useRef } from "react";
import { Copy, Share2 } from "lucide-react";
import {
  FacebookBrandIcon,
  TelegramBrandIcon,
  XBrandIcon,
} from "@/app/components/ui/icons";
import {
  Alert,
  MaggaGlassButton,
  Portal,
  Tooltip,
} from "@/app/components/ui/primitives";

interface ShareButtonProps {
  title: string;
  slug: string;
}

export default function ShareButton({ title, slug }: ShareButtonProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showCopied, setShowCopied] = useState(false);
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const getShareUrl = useCallback(() => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/${slug}`;
    }
    return `https://magga.vercel.app/${slug}`;
  }, [slug]);

  const handleClose = useCallback((restoreFocus = true) => {
    setMenuOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        if (
          triggerRef.current?.isConnected &&
          document.activeElement === document.body
        ) {
          triggerRef.current.focus({ preventScroll: true });
        }
      });
    }
  }, []);

  const handleShare = useCallback(async () => {
    const url = getShareUrl();

    // Use native share API on mobile if available
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        // A failed native API can still use the local share menu.
      }
    }

    setMenuOpen((open) => !open);
  }, [title, getShareUrl]);

  // Focus first menu item on open & close on Escape / outside click
  useEffect(() => {
    if (!menuOpen) return;

    queueMicrotask(() => {
      menuRef.current
        ?.querySelector<HTMLElement>('[role="menuitem"]')
        ?.focus({ preventScroll: true });
    });

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        handleClose(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        triggerRef.current?.focus({ preventScroll: true });
        return;
      }
      if (!menuRef.current) return;
      const items = Array.from(
        menuRef.current.querySelectorAll<HTMLElement>('[role="menuitem"]')
      );
      if (items.length === 0) return;
      const currentIndex = items.indexOf(document.activeElement as HTMLElement);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        items[(currentIndex + 1) % items.length]?.focus({ preventScroll: true });
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        items[(currentIndex - 1 + items.length) % items.length]?.focus({
          preventScroll: true,
        });
      } else if (event.key === "Home") {
        event.preventDefault();
        items[0]?.focus({ preventScroll: true });
      } else if (event.key === "End") {
        event.preventDefault();
        items[items.length - 1]?.focus({ preventScroll: true });
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, handleClose]);

  // Auto-hide copied toast after 2 seconds
  useEffect(() => {
    if (!showCopied) return;
    const timer = setTimeout(() => setShowCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [showCopied]);

  const handleCopyLink = useCallback(async () => {
    handleClose();
    try {
      await navigator.clipboard.writeText(getShareUrl());
      setShowCopied(true);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = getShareUrl();
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setShowCopied(true);
    }
  }, [getShareUrl, handleClose]);

  const handleShareX = useCallback(() => {
    handleClose();
    const url = getShareUrl();
    window.open(
      `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }, [title, getShareUrl, handleClose]);

  const handleShareFacebook = useCallback(() => {
    handleClose();
    const url = getShareUrl();
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }, [getShareUrl, handleClose]);

  const handleShareTelegram = useCallback(() => {
    handleClose();
    const url = getShareUrl();
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }, [title, getShareUrl, handleClose]);

  return (
    <>
      <div ref={containerRef} className="relative inline-flex">
        <Tooltip title="แชร์">
          <MaggaGlassButton
            ref={triggerRef}
            tone="neutral"
            size="md"
            onClick={handleShare}
            aria-label="แชร์มังงะเรื่องนี้"
            id={`${menuId}-trigger`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? menuId : undefined}
            className="!h-[44px] !w-[44px] !px-0 rounded-[10px] border-white/15 bg-white/[0.04] text-white/70 hover:border-amber-400/30 hover:bg-amber-400/[0.06] hover:text-amber-400"
          >
            <Share2 aria-hidden="true" className="h-[18px] w-[18px]" />
          </MaggaGlassButton>
        </Tooltip>

        {menuOpen && (
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-labelledby={`${menuId}-trigger`}
            className="absolute top-full right-0 z-50 mt-1.5 min-w-[180px] rounded-xl border border-white/10 bg-[#171717] py-1 text-[#fafafa] shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={handleCopyLink}
              className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 px-3.5 text-left text-sm transition hover:bg-white/[0.08] focus-visible:bg-white/[0.08] focus-visible:outline-none"
            >
              <Copy aria-hidden="true" className="h-4 w-4 shrink-0 text-[#a3a3a3]" />
              <span>คัดลอกลิงก์</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleShareX}
              className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 px-3.5 text-left text-sm transition hover:bg-white/[0.08] focus-visible:bg-white/[0.08] focus-visible:outline-none"
            >
              <XBrandIcon className="h-4 w-4 shrink-0 text-[#a3a3a3]" />
              <span>แชร์ไป X</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleShareFacebook}
              className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 px-3.5 text-left text-sm transition hover:bg-white/[0.08] focus-visible:bg-white/[0.08] focus-visible:outline-none"
            >
              <FacebookBrandIcon className="h-4 w-4 shrink-0 text-[#1877f2]" />
              <span>แชร์ไป Facebook</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleShareTelegram}
              className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 px-3.5 text-left text-sm transition hover:bg-white/[0.08] focus-visible:bg-white/[0.08] focus-visible:outline-none"
            >
              <TelegramBrandIcon className="h-4 w-4 shrink-0 text-[#0088cc]" />
              <span>แชร์ไป Telegram</span>
            </button>
          </div>
        )}
      </div>

      {showCopied && (
        <Portal>
          <div className="fixed bottom-6 left-1/2 z-[1400] -translate-x-1/2">
            <Alert
              severity="warning"
              variant="filled"
              className="border-[#fbbf24] bg-[#fbbf24] font-semibold text-black shadow-lg"
            >
              คัดลอกลิงก์แล้ว!
            </Alert>
          </div>
        </Portal>
      )}
    </>
  );
}
