"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Play } from "lucide-react";
import { Portal } from "@/app/components/ui/primitives";
import { readingEntries, saveReadingEntry } from "@/lib/reader-storage";
import { cn } from "@/lib/cn";

function getSavedProgress(mangaId: string) {
  try {
    return readingEntries(localStorage)[mangaId] || null;
  } catch {
    return null;
  }
}

interface ReadingProgressProps {
  mangaId: string;
  mangaTitle: string;
  mangaSlug: string;
  remember?: boolean;
  currentPage: number;
  totalPages: number;
  pageRefs?: React.RefObject<(HTMLDivElement | null)[]>;
}

export default function ReadingProgress({
  mangaId,
  mangaTitle,
  mangaSlug,
  remember = true,
  currentPage,
  totalPages,
  pageRefs,
}: ReadingProgressProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [showResume, setShowResume] = useState(false);
  const [savedPage, setSavedPage] = useState(0);
  const hasScrolledRef = useRef(false);
  const progress = totalPages > 0 ? ((currentPage + 1) / totalPages) * 100 : 0;
  const clampedProgress = Math.max(0, Math.min(100, progress));

  // Check for saved progress on mount
  useEffect(() => {
    if (!remember) return;
    const saved = getSavedProgress(mangaId);
    if (saved && saved.page > 0 && saved.page < totalPages - 1) {
      setSavedPage(saved.page);
      setShowResume(true);
      // Auto-hide after 8 seconds
      const timer = setTimeout(() => setShowResume(false), 8000);
      return () => clearTimeout(timer);
    }
  }, [mangaId, totalPages, remember]);

  // Save progress as user reads
  useEffect(() => {
    if (remember && currentPage > 0) {
      try {
        saveReadingEntry(localStorage, mangaId, {
          page: currentPage,
          totalPages,
          timestamp: Date.now(),
          title: mangaTitle,
          slug: mangaSlug,
        });
        document.documentElement.dataset.maggaResume = Object.values(
          readingEntries(localStorage)
        ).some(
          (entry) =>
            entry.page > 0 && entry.page < entry.totalPages - 1 && entry.slug
        )
          ? "true"
          : "false";
      } catch {
        /* Optional local history. */
      }
    }
  }, [mangaId, mangaTitle, mangaSlug, currentPage, totalPages, remember]);

  // Scroll visibility
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    const handleScroll = () => {
      hasScrolledRef.current = true;
      setIsVisible((prev) => (prev ? prev : true));
      clearTimeout(timeout);
      timeout = setTimeout(() => setIsVisible(false), 2000);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearTimeout(timeout);
    };
  }, []);

  const handleResume = useCallback(() => {
    setShowResume(false);
    if (pageRefs?.current?.[savedPage]) {
      pageRefs.current[savedPage]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    } else {
      // Fallback: scroll by estimated position
      const estimatedPosition =
        (savedPage / totalPages) * document.documentElement.scrollHeight;
      window.scrollTo({ top: estimatedPosition, behavior: "smooth" });
    }
  }, [savedPage, totalPages, pageRefs]);

  return (
    <Portal>
      {/* Resume Reading Banner */}
      {showResume && (
        <aside
          aria-label="อ่านต่อจากหน้าที่บันทึกไว้"
          className="fixed left-1/2 z-[1200] box-border flex w-max max-w-[calc(100vw-24px)] -translate-x-1/2 flex-nowrap items-center gap-2 rounded-2xl border border-[#d97706]/35 bg-[#1e1e22] px-5 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-md animate-[slideUp_0.3s_ease-out]"
          style={{
            bottom: "calc(60px + env(safe-area-inset-bottom, 0px))",
          }}
        >
          <p className="min-w-0 flex-auto text-sm text-magga-text-secondary [overflow-wrap:anywhere]">
            อ่านค้างไว้หน้า {savedPage + 1}/{totalPages}
          </p>
          <button
            type="button"
            onClick={handleResume}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-magga-gold px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-[#141416] transition hover:bg-magga-gold-hover"
          >
            <Play aria-hidden="true" className="h-4 w-4 fill-current" />
            <span>อ่านต่อ</span>
          </button>
          <button
            type="button"
            onClick={() => setShowResume(false)}
            aria-label="ปิดการแจ้งเตือนอ่านต่อ"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg px-2 text-sm text-magga-text-secondary transition hover:bg-white/[0.08] hover:text-magga-text"
          >
            ✕
          </button>
        </aside>
      )}

      {/* Bottom Progress Bar */}
      <nav
        aria-label="ควบคุมการอ่าน"
        className={cn(
          "fixed right-0 bottom-0 left-0 z-[1100] border-t border-white/[0.08] bg-magga-bg px-4 pt-1.5 backdrop-blur-md transition-transform duration-300 ease-in-out",
          isVisible ? "translate-y-0" : "translate-y-full"
        )}
        style={{
          paddingBottom: "max(6px, env(safe-area-inset-bottom, 0px))",
        }}
      >
        <div className="mx-auto flex max-w-[1000px] items-center justify-between">
          <span
            className="shrink-0 text-xs font-semibold whitespace-nowrap text-magga-gold-hover tabular-nums"
            style={{ width: `${8 + String(totalPages).length * 2}ch` }}
          >
            หน้า {currentPage + 1}/{totalPages}
          </span>
          <div className="mx-4 min-w-0 max-w-[200px] flex-1">
            <div
              role="progressbar"
              aria-label="ความคืบหน้าการอ่าน"
              aria-valuenow={Math.round(clampedProgress)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1 w-full overflow-hidden rounded bg-white/10"
            >
              <div
                className="h-full rounded bg-magga-gold-hover transition-[width] duration-300 ease-out"
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
          </div>
          <span className="w-[5ch] shrink-0 text-right text-xs whitespace-nowrap text-magga-text-secondary tabular-nums">
            {Math.round(clampedProgress)}%
          </span>
        </div>
      </nav>
    </Portal>
  );
}
