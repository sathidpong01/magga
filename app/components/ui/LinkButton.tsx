"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { MaggaGlassButton } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

type LinkButtonProps = {
  href: string;
  prefetch?: boolean;
  variant?: "contained" | "outlined" | "text";
  size?: "sm" | "md" | "lg";
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
};

export default function LinkButton({
  href,
  prefetch = false,
  variant = "contained",
  size = "md",
  startIcon,
  endIcon,
  className,
  children,
  "aria-label": ariaLabel,
}: LinkButtonProps) {
  const tone = variant === "contained" ? "gold" : "neutral";
  const icon = startIcon ?? endIcon;
  const iconPosition = startIcon ? "start" : "end";

  return (
    <MaggaGlassButton
      asChild
      tone={tone}
      size={size}
      icon={icon}
      iconPosition={iconPosition}
      className={cn(
        "rounded-[10px]",
        variant === "text" && "bg-transparent border-transparent text-magga-text-secondary hover:bg-white/[0.06] hover:text-magga-text",
        className
      )}
    >
      <Link href={href} prefetch={prefetch} aria-label={ariaLabel}>
        {children}
      </Link>
    </MaggaGlassButton>
  );
}
