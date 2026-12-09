"use client";

import { cn } from "@/lib/cn";

function buildPages(current: number, total: number): Array<number | "ellipsis-left" | "ellipsis-right"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis-left" | "ellipsis-right"> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push("ellipsis-left");
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < total - 1) pages.push("ellipsis-right");
  pages.push(total);
  return pages;
}

export function Pagination({
  count,
  page,
  onChange,
  disabled = false,
  className,
}: {
  count: number;
  page: number;
  onChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
}) {
  if (count <= 1) return null;
  const items = buildPages(page, count);

  return (
    <nav aria-label="การแบ่งหน้า" className={cn("flex items-center justify-center gap-1.5 flex-wrap", className)}>
      <button
        type="button"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="หน้าก่อนหน้า"
        className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-sm font-medium text-magga-text-secondary transition hover:border-magga-gold/40 hover:text-magga-text disabled:cursor-not-allowed disabled:opacity-35"
      >
        ‹
      </button>
      {items.map((item) =>
        typeof item === "string" ? (
          <span key={item} className="px-1.5 text-sm text-magga-text-muted select-none">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            disabled={disabled}
            aria-current={item === page ? "page" : undefined}
            onClick={() => onChange(item)}
            className={cn(
              "inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border px-2.5 text-sm font-semibold transition",
              item === page
                ? "border-magga-gold bg-magga-gold text-[#0f0f14]"
                : "border-white/10 bg-white/[0.03] text-magga-text-secondary hover:border-magga-gold/40 hover:text-magga-text",
              disabled && "cursor-not-allowed opacity-50"
            )}
          >
            {item}
          </button>
        )
      )}
      <button
        type="button"
        disabled={disabled || page >= count}
        onClick={() => onChange(page + 1)}
        aria-label="หน้าถัดไป"
        className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-sm font-medium text-magga-text-secondary transition hover:border-magga-gold/40 hover:text-magga-text disabled:cursor-not-allowed disabled:opacity-35"
      >
        ›
      </button>
    </nav>
  );
}
