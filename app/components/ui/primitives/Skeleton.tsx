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
        "block animate-pulse bg-white/[0.08]",
        variant === "circular" && "rounded-full",
        variant === "rounded" && "rounded-lg",
        variant === "rectangular" && "rounded",
        variant === "text" && "rounded h-[1em]",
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
