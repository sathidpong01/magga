"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MaggaGlassButton } from "@/app/components/ui/primitives";
import { readingEntries, type ReadingEntry } from "@/lib/reader-storage";

export default function ContinueReading() {
  const [entry, setEntry] = useState<ReadingEntry>();
  useEffect(() => {
    try {
      const latest = Object.values(readingEntries(localStorage))
        .filter(
          (value) =>
            value.page > 0 &&
            value.page < value.totalPages - 1 &&
            typeof value.title === "string" &&
            typeof value.slug === "string" &&
            /^[^/?#]+$/.test(value.slug)
        )
        .sort((a, b) => b.timestamp - a.timestamp)[0];
      setEntry(latest);
      document.documentElement.dataset.maggaResume = latest ? "true" : "false";
    } catch {
      /* Optional device-local history. */
    }
  }, []);
  return (
    <div className="magga-continue-slot">
      {entry && (
        <div className="flex h-[72px] items-center gap-3 border-b border-white/[0.08]">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-magga-text">
              อ่านต่อ: {entry.title}
            </p>
            <p className="text-xs text-magga-text-secondary">
              อ่านค้างไว้หน้า {entry.page + 1}/{entry.totalPages}
            </p>
          </div>
          <MaggaGlassButton
            asChild
            tone="gold"
            size="md"
            className="!h-[44px] shrink-0 rounded-[10px]"
          >
            <Link
              href={`/${encodeURIComponent(entry.slug!)}#reader-resume`}
              prefetch={false}
              className="no-underline"
            >
              อ่านต่อ
            </Link>
          </MaggaGlassButton>
        </div>
      )}
    </div>
  );
}
