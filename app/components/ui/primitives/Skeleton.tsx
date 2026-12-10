import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

export interface SkeletonProps {
  className?: string;
  variant?: "rectangular" | "circular" | "rounded" | "text";
  width?: number | string;
  height?: number | string;
  style?: CSSProperties;
}

export function Skeleton({
  className,
  variant = "rectangular",
  width,
  height,
  style,
}: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative block overflow-hidden bg-white/[0.06]",
        "after:absolute after:inset-0 after:-translate-x-full after:animate-[shimmer_1.6s_infinite] after:bg-gradient-to-r after:from-transparent after:via-white/[0.07] after:to-transparent after:content-['']",
        variant === "circular" && "rounded-full",
        variant === "rounded" && "rounded-lg",
        variant === "rectangular" && "rounded",
        variant === "text" && "h-[1em] rounded",
        className
      )}
      style={{
        width: typeof width === "number" ? `${width}px` : width,
        height: typeof height === "number" ? `${height}px` : height,
        ...style,
      }}
    />
  );
}
