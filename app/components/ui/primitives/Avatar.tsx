import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Avatar({
  src,
  alt,
  size = 36,
  shape = "circle",
  className,
  children,
}: {
  src?: string | null;
  alt?: string;
  size?: number;
  shape?: "circle" | "rounded";
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden bg-magga-surface-elevated font-semibold text-magga-text select-none",
        shape === "circle" ? "rounded-full" : "rounded-md",
        className
      )}
      style={{ width: size, height: size, fontSize: Math.max(12, Math.round(size * 0.42)) }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt ?? ""}
          width={size}
          height={size}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        children ?? (alt ? alt.charAt(0).toUpperCase() : "?")
      )}
    </span>
  );
}
