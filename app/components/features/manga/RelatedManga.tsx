"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Skeleton } from "@/app/components/ui/primitives";
import { maggaTypography } from "@/lib/design-tokens";
import { cn } from "@/lib/cn";
import MangaCard, { type MangaWithDetails } from "./MangaCard";

const gridClass =
  "col-start-1 row-start-1 grid min-w-0 grid-cols-2 content-start gap-3 sm:grid-cols-4 sm:gap-4";
const coverSizes =
  "(max-width: 599px) calc((100vw - 44px) / 2), (max-width: 1199px) calc((100vw - 96px) / 4), 238px";

export default function RelatedManga({ mangaId }: { mangaId: string }) {
  return <RelatedMangaBoundary key={mangaId} mangaId={mangaId} />;
}

function RelatedMangaBoundary({ mangaId }: { mangaId: string }) {
  const host = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [mangas, setMangas] = useState<MangaWithDetails[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!host.current) return;
    if (!("IntersectionObserver" in window)) {
      setActive(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setActive(true);
      },
      { rootMargin: "400px 0px" }
    );
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/manga/${mangaId}/related`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data.mangas)) throw new Error();
        if (!controller.signal.aborted) setMangas(data.mangas.slice(0, 4));
      } catch {
        if (!controller.signal.aborted)
          setError("โหลดเรื่องที่เกี่ยวข้องไม่ได้ กรุณาลองใหม่");
      }
    }
    void load();
    return () => controller.abort();
  }, [active, attempt, mangaId]);

  const pending = mangas === null && !error;
  return (
    <section
      ref={host}
      aria-label="เรื่องที่เกี่ยวข้อง"
      className="mt-6"
    >
      <h2 className="mb-4 text-lg font-bold text-magga-text">
        เรื่องที่เกี่ยวข้อง
      </h2>
      <div aria-busy={active && pending} className="grid">
        {/* Keep the same four slots for loading, sparse results, empty and error states. */}
        <div
          aria-hidden="true"
          className={cn(gridClass, pending ? "visible" : "invisible")}
        >
          {[0, 1, 2, 3].map((index) => (
            <div key={index}>
              <Skeleton
                variant="rectangular"
                className={cn(
                  "aspect-[3/4] h-auto w-full rounded-[10px] bg-[#1e1e22]",
                  !(active && pending) && "animate-none"
                )}
              />
              <div className="flex flex-col gap-[3px] px-0.5 pt-2 pb-1">
                <Skeleton
                  variant="rectangular"
                  height={maggaTypography.cardTitleHeight}
                  width="85%"
                  className="animate-none"
                />
                <Skeleton
                  variant="rectangular"
                  height={maggaTypography.cardAuthorHeight}
                  width="60%"
                  className="animate-none"
                />
                <Skeleton
                  variant="rectangular"
                  height={maggaTypography.cardStatsHeight}
                  width="70%"
                  className="mt-[1px] animate-none"
                />
              </div>
            </div>
          ))}
        </div>
        {mangas && mangas.length > 0 && (
          <div className={gridClass}>
            {mangas.map((manga) => (
              <MangaCard key={manga.id} manga={manga} imageSizes={coverSizes} />
            ))}
          </div>
        )}
        <div role="status" className="col-start-1 row-start-1 min-w-0 self-start">
          {error && (
            <Alert
              severity="error"
              action={
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setAttempt((value) => value + 1);
                  }}
                  className="min-h-[44px] cursor-pointer rounded-lg border border-red-400/30 px-3 text-xs font-semibold text-red-100 transition hover:bg-red-500/20"
                >
                  ลองใหม่
                </button>
              }
            >
              {error}
            </Alert>
          )}
          {mangas?.length === 0 && (
            <p className="text-magga-text-secondary">
              ยังไม่มีเรื่องที่เกี่ยวข้อง
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
