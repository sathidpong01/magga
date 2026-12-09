"use client";

import { useRef, useEffect, useState, forwardRef, useMemo } from "react";
import Image from "next/image";
import { readingEntries } from "@/lib/reader-storage";
import ReadingProgress from "@/app/components/ui/ReadingProgress";
import { cn } from "@/lib/cn";

// Page data can be string (legacy) or object with dimensions (new)
interface PageData {
  url: string;
  width?: number;
  height?: number;
}

interface MangaReaderProps {
  mangaId: string;
  mangaTitle: string;
  mangaSlug?: string;
  remember?: boolean;
  pages: string[] | PageData[]; // Support both legacy and new format
}

export default function MangaReader({
  mangaId,
  mangaTitle,
  mangaSlug = "",
  remember = true,
  pages,
}: MangaReaderProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.location.hash !== "#reader-resume"
    )
      return;
    try {
      const saved = readingEntries(localStorage)[mangaId];
      const page = saved && saved.page < pages.length - 1 ? saved.page : 0;
      requestAnimationFrame(() =>
        pageRefs.current[page]?.scrollIntoView({
          block: "start",
          behavior: "instant",
        })
      );
    } catch {
      /* Reading still works without storage. */
    }
  }, [mangaId, pages.length]);

  // Normalize pages to PageData format (support both legacy string[] and new object[])
  const normalizedPages: PageData[] = useMemo(() => {
    return pages.map((page) => {
      if (typeof page === "string") {
        // Legacy format: just URL string
        return { url: page, width: 0, height: 0 };
      }
      // New format: object with url, width, height
      return page;
    });
  }, [pages]);

  // Track current page with IntersectionObserver
  useEffect(() => {
    // Limited WebViews can still display the server-rendered pages.
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = pageRefs.current.indexOf(
              entry.target as HTMLDivElement
            );
            if (index !== -1) {
              setCurrentPage(index);
            }
          }
        });
      },
      { rootMargin: "-40% 0px -40% 0px", threshold: 0 }
    );

    pageRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, [pages.length]);

  return (
    <div data-magga-reader="" className="relative">
      {/* Reading Progress Indicator */}
      <ReadingProgress
        mangaId={mangaId}
        mangaTitle={mangaTitle}
        mangaSlug={mangaSlug}
        remember={remember}
        currentPage={currentPage}
        totalPages={pages.length}
        pageRefs={pageRefs}
      />

      <div className="flex flex-col items-center gap-2 sm:gap-3">
        {normalizedPages.map((pageData, index) => (
          <ReaderPage
            key={`${index}:${pageData.url}`}
            ref={(el: HTMLDivElement | null) => {
              pageRefs.current[index] = el;
            }}
            mangaTitle={mangaTitle}
            pageData={pageData}
            imageIndex={index}
          />
        ))}
      </div>
    </div>
  );
}

interface ReaderPageProps {
  mangaTitle: string;
  pageData: PageData;
  imageIndex: number;
}

const ReaderPage = forwardRef<HTMLDivElement, ReaderPageProps>(
  function ReaderPage({ mangaTitle, pageData, imageIndex }, ref) {
    const [imageLoading, setImageLoading] = useState(true);
    const [imageFailed, setImageFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const imageRef = useRef<HTMLImageElement | null>(null);

    useEffect(() => {
      const image = imageRef.current;
      if (image?.complete && image.naturalWidth > 0) {
        setImageLoading(false);
      }
    }, [pageData.url, attempt]);

    return (
      <div
        ref={ref}
        id={`reader-page-${imageIndex}`}
        className="relative w-full max-w-none scroll-mt-[72px] leading-none lg:max-w-[1000px]"
      >
        {/* Image with Skeleton Loading */}
        <div
          className="relative"
          style={
            imageFailed
              ? {
                  aspectRatio: `${pageData.width || 900} / ${pageData.height || 1273}`,
                }
              : undefined
          }
        >
          {/* Skeleton Placeholder - stays behind until image loads */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#1e1e22] transition-opacity duration-300 ease-in-out after:absolute after:inset-0 after:animate-[shimmer_1.5s_infinite] after:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.05),transparent)] after:content-['']",
              imageLoading ? "opacity-100" : "opacity-0"
            )}
          />
          <Image
            key={`${pageData.url}:${attempt}`}
            data-magga-protected-image=""
            draggable={false}
            ref={imageRef}
            src={pageData.url}
            alt={`Page ${imageIndex + 1} of ${mangaTitle}`}
            // Use dimensions when available (prevents CLS), fallback to standard manga ratio for legacy data
            width={pageData.width || 900}
            height={pageData.height || 1273}
            sizes="(max-width: 1199px) 100vw, 1000px"
            unoptimized
            style={{
              position: "relative",
              zIndex: 1,
              width: "100%",
              height: "auto",
              display: imageFailed ? "none" : "block",
            }}
            preload={imageIndex === 0}
            loading={imageIndex === 0 ? undefined : "lazy"}
            onLoad={() => setImageLoading(false)}
            onError={() => {
              setImageLoading(false);
              setImageFailed(true);
            }}
          />
          {imageFailed && (
            <div
              role="alert"
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#1e1e22] p-4 leading-[1.75]"
            >
              <p className="text-magga-text-secondary">
                โหลดภาพหน้า {imageIndex + 1} ไม่สำเร็จ
              </p>
              <button
                type="button"
                onClick={() => {
                  setImageFailed(false);
                  setImageLoading(true);
                  setAttempt((value) => value + 1);
                }}
                className="min-h-[44px] cursor-pointer rounded-lg border border-magga-gold/40 bg-magga-gold/15 px-4 py-2 text-sm font-semibold text-magga-gold-hover transition hover:bg-magga-gold/25"
              >
                โหลดภาพนี้อีกครั้ง
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
);
