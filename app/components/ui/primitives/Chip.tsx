import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export type ChipTone = "default" | "gold" | "emerald" | "danger" | "info" | "frosted";

const toneClasses: Record<ChipTone, string> = {
  default: "border-white/12 bg-white/[0.06] text-magga-text",
  gold: "border-magga-gold/35 bg-magga-gold/15 text-magga-gold-hover",
  emerald: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  danger: "border-red-500/30 bg-red-500/15 text-red-400",
  info: "border-sky-500/30 bg-sky-500/15 text-sky-300",
  frosted: "border-white/15 bg-[#121216]/85 text-magga-text backdrop-blur-md",
};

export interface ChipProps {
  label: ReactNode;
  tone?: ChipTone;
  size?: "sm" | "md";
  icon?: ReactNode;
  href?: string;
  onClick?: () => void;
  onDelete?: () => void;
  className?: string;
}

export function Chip({
  label,
  tone = "default",
  size = "sm",
  icon,
  href,
  onClick,
  onDelete,
  className,
}: ChipProps) {
  const classes = cn(
    "inline-flex items-center gap-1.5 rounded-lg border font-semibold whitespace-nowrap transition leading-[1.75]",
    size === "sm" ? "min-h-[28px] px-2.5 text-xs" : "min-h-[32px] px-3 text-[0.82rem]",
    toneClasses[tone],
    (href || onClick) &&
      "cursor-pointer hover:border-magga-gold/50 hover:text-magga-gold-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover",
    className
  );

  const content = (
    <>
      {icon ? <span className="inline-flex shrink-0 items-center">{icon}</span> : null}
      <span>{label}</span>
      {onDelete ? (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDelete();
          }}
          aria-label="ลบรายการ"
          className="ml-0.5 inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full hover:bg-white/15"
        >
          ×
        </button>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} prefetch={false} className={classes}>
        {content}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    );
  }

  return <span className={classes}>{content}</span>;
}
