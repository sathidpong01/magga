"use client";

import { deliverEvent } from "@/lib/event-transport";
import { useState, useEffect, useRef } from "react";
import { Star } from "lucide-react";
import {
  Alert,
  MaggaGlassButton,
  Spinner,
  Tooltip,
} from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

interface MangaViewRatingProps {
  mangaId: string;
  initialViewCount: number;
  initialAverageRating: number;
  initialRatingCount: number;
  hideViewCount?: boolean;
  hideInteractive?: boolean;
  hideAverage?: boolean;
  trackViewOnMount?: boolean;
}

export default function MangaViewRating({
  mangaId,
  initialViewCount,
  initialAverageRating,
  initialRatingCount,
  hideViewCount = false,
  hideInteractive = false,
  hideAverage = false,
  trackViewOnMount = false,
}: MangaViewRatingProps) {
  const [averageRating, setAverageRating] = useState(initialAverageRating);
  const [ratingCount, setRatingCount] = useState(initialRatingCount);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  const [active, setActive] = useState(false);
  const [identityLoading, setIdentityLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const submitLock = useRef(false);
  const viewDelivery = useRef<Promise<boolean> | null>(null);
  const viewActive = useRef(false);
  const ratingRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const update = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          mangaId: string;
          averageRating: number;
          ratingCount: number;
          userRating: number;
        }>
      ).detail;
      if (detail?.mangaId !== mangaId) return;
      setAverageRating(detail.averageRating);
      setRatingCount(detail.ratingCount);
      setUserRating(detail.userRating);
    };
    window.addEventListener("magga-rating-updated", update);
    return () => window.removeEventListener("magga-rating-updated", update);
  }, [mangaId]);

  // Track a page view only from the designated instance and only once the tab is visible.
  useEffect(() => {
    viewActive.current = trackViewOnMount;
    if (!viewActive.current) return;

    const postView = () => {
      if (viewDelivery.current || document.visibilityState !== "visible") return;
      viewDelivery.current = deliverEvent(`/api/manga/${mangaId}/view`, { eventId: crypto.randomUUID() }, {
        isCurrent: () => viewActive.current,
      });
    };

    postView();
    document.addEventListener("visibilitychange", postView);

    return () => {
      viewActive.current = false;
      document.removeEventListener("visibilitychange", postView);
    };
  }, [mangaId, trackViewOnMount]);

  // Load FingerprintJS and fetch existing rating
  useEffect(() => {
    if (hideInteractive || !active) return;
    let cancelled = false;
    setIdentityLoading(true);
    setError("");
    const loadRating = () => {
      void import("@fingerprintjs/fingerprintjs")
        .then((FingerprintJS) => {
          return FingerprintJS.load()
            .then((fp) => fp.get())
            .then((result) => {
              if (cancelled) return;
              const visitorId = result.visitorId;
              setFingerprint(visitorId);
              fetch(
                `/api/manga/${mangaId}/rating?fingerprint=${encodeURIComponent(visitorId)}`,
              )
                .then((r) => {
                  if (!r.ok) throw new Error("โหลดคะแนนไม่ได้");
                  return r.json();
                })
                .then((data) => {
                  if (cancelled) return;
                  setUserRating(data.userRating ?? null);
                  if (data.averageRating !== undefined)
                    setAverageRating(data.averageRating);
                  if (data.ratingCount !== undefined)
                    setRatingCount(data.ratingCount);
                })
                .catch(() => {
                  if (!cancelled)
                    setError("โหลดคะแนนเดิมไม่สำเร็จ แต่ยังกดให้คะแนนได้ตามปกติ");
                });
            });
        })
        .catch(() => {
          if (!cancelled) setError("ยังให้คะแนนตอนนี้ไม่ได้ กรุณาลองใหม่อีกครั้ง");
        })
        .finally(() => {
          if (!cancelled) setIdentityLoading(false);
        });
    };
    loadRating();
    return () => {
      cancelled = true;
    };
  }, [mangaId, hideInteractive, active, attempt]);

  const handleRate = async (rating: number) => {
    if (!fingerprint || submitLock.current) return;
    submitLock.current = true;
    setError("");
    setNotice("");
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/manga/${mangaId}/rating`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, fingerprint }),
      });
      const data = await res.json();
      if (res.ok) {
        setUserRating(rating);
        setAverageRating(data.averageRating);
        setRatingCount(data.ratingCount);
        setNotice("บันทึกคะแนนแล้ว");
        window.dispatchEvent(
          new CustomEvent("magga-rating-updated", {
            detail: {
              mangaId,
              averageRating: data.averageRating,
              ratingCount: data.ratingCount,
              userRating: rating,
            },
          }),
        );
      } else
        setError(
          res.status === 429
            ? "ให้คะแนนถี่เกินไป กรุณาลองใหม่ภายหลัง"
            : "บันทึกคะแนนไม่ได้ กรุณาลองใหม่",
        );
    } catch {
      setError("เชื่อมต่อไม่ได้ กรุณาลองให้คะแนนอีกครั้ง");
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  const displayRating = hoverRating ?? userRating ?? 0;

  // Render a star icon based on position relative to a fractional value
  function AverageStar({
    position,
    value,
  }: {
    position: number;
    value: number;
  }) {
    const full = value >= position;
    const half = !full && value >= position - 0.5;
    if (full) {
      return (
        <Star
          aria-hidden="true"
          className="h-5 w-5 fill-[#d97706] text-[#d97706]"
        />
      );
    }
    if (half) {
      return (
        <span
          aria-hidden="true"
          className="relative inline-flex h-5 w-5 items-center justify-center"
        >
          <Star className="h-5 w-5 text-white/25" />
          <span className="absolute inset-y-0 left-0 w-1/2 overflow-hidden">
            <Star className="h-5 w-5 fill-[#d97706] text-[#d97706]" />
          </span>
        </span>
      );
    }
    return <Star aria-hidden="true" className="h-5 w-5 text-white/25" />;
  }

  return (
    <div ref={ratingRef} className="flex flex-col gap-1">
      {/* Average rating display (read-only, visual) */}
      {!hideAverage && (
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((pos) => (
            <AverageStar key={pos} position={pos} value={averageRating} />
          ))}
          <span className="ml-1.5 text-sm font-bold text-magga-gold">
            {averageRating > 0 ? averageRating.toFixed(1) : "—"}
          </span>
          <span className="ml-1 text-xs text-magga-text-secondary">
            ({ratingCount} คะแนน)
          </span>
        </div>
      )}

      {/* Interactive user rating row */}
      {!hideInteractive && !active && (
        <MaggaGlassButton
          tone="neutral"
          size="md"
          onClick={() => setActive(true)}
          className="min-h-[44px] self-start rounded-[10px] border-magga-gold/35 text-magga-gold-hover hover:border-magga-gold"
        >
          ให้คะแนนเรื่องนี้
        </MaggaGlassButton>
      )}
      {!hideInteractive && active && (
        <div
          role="group"
          aria-label="คะแนนของคุณ"
          className="flex flex-wrap items-center gap-0.5"
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <Tooltip key={star} title={`ให้ ${star} ดาว`}>
              <button
                type="button"
                aria-label={`ให้ ${star} ดาว`}
                aria-pressed={userRating === star}
                onClick={() => handleRate(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(null)}
                disabled={isSubmitting || identityLoading || !fingerprint}
                className={cn(
                  "inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover disabled:cursor-not-allowed disabled:opacity-40",
                  displayRating >= star
                    ? "text-magga-gold"
                    : "text-magga-text-secondary"
                )}
              >
                <Star
                  aria-hidden="true"
                  className={cn(
                    "h-[18px] w-[18px]",
                    displayRating >= star && "fill-current"
                  )}
                />
              </button>
            </Tooltip>
          ))}
          {isSubmitting && (
            <Spinner
              label="กำลังบันทึกคะแนน"
              size={14}
              className="ml-1"
            />
          )}
          {userRating && !isSubmitting && (
            <span className="ml-1 text-xs text-magga-text-secondary">
              คุณให้ {userRating} ดาว
            </span>
          )}
        </div>
      )}
      {active && !hideInteractive && (
        <p className="text-xs text-magga-text-secondary">
          ระบบจะจำอุปกรณ์นี้ไว้เพื่อกันการกดให้คะแนนซ้ำ (อ่านเพิ่มในนโยบายความเป็นส่วนตัว)
        </p>
      )}
      {identityLoading && (
        <p role="status" className="text-sm text-magga-text-secondary">
          กำลังเตรียมการให้คะแนน...
        </p>
      )}
      {error && (
        <Alert
          severity="error"
          action={
            !fingerprint ? (
              <button
                type="button"
                onClick={() => setAttempt((value) => value + 1)}
                className="min-h-[36px] cursor-pointer rounded-lg border border-red-400/30 px-3 text-xs font-semibold text-red-100 transition hover:bg-red-500/20"
              >
                ลองใหม่
              </button>
            ) : undefined
          }
        >
          {error}
        </Alert>
      )}
      <div aria-live="polite">
        {notice && (
          <p className="text-sm text-magga-emerald">
            {notice}
          </p>
        )}
      </div>
    </div>
  );
}
