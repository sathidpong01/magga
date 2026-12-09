"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

type LinkChipProps = {
  href: string;
  prefetch?: boolean;
  label: ReactNode;
  icon?: ReactNode;
  size?: "small" | "medium";
  className?: string;
  "aria-label"?: string;
};

export default function LinkChip({
  href,
  prefetch = false,
  label,
  icon,
  size = "small",
  className,
  "aria-label": ariaLabel,
}: LinkChipProps) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.06] font-semibold text-magga-text no-underline transition hover:border-magga-gold/50 hover:bg-magga-gold/15 hover:text-magga-gold-hover leading-[1.75]",
        size === "small" ? "min-h-[28px] px-2.5 text-xs" : "min-h-[34px] px-3 text-sm",
        className
      )}
    >
      {icon ? <span className="inline-flex shrink-0 items-center">{icon}</span> : null}
      <span>{label}</span>
    </Link>
  );
}
