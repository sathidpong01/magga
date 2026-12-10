"use client";

import type { ReactNode } from "react";
import { GlassButton, type GlassButtonProps } from "@/components/liquid-glass/glass-button";
import { GlassActionButton, type GlassActionButtonProps } from "@/components/liquid-glass/glass-action-button";
import { cn } from "@/lib/cn";

export type MaggaButtonTone = "gold" | "neutral" | "danger" | "emerald" | "clear";

const maggaFocusClass =
  "focus-visible:ring-2 focus-visible:ring-magga-gold-hover focus-visible:ring-offset-2 focus-visible:ring-offset-magga-bg";

const toneStyles: Record<MaggaButtonTone, { material: "tinted" | "clear"; className: string }> = {
  gold: {
    material: "tinted",
    className: "bg-magga-gold text-magga-bg hover:bg-magga-gold-hover",
  },
  neutral: {
    material: "tinted",
    className: "bg-magga-surface-elevated text-magga-text border border-white/15 hover:bg-[#32323a]",
  },
  danger: {
    material: "tinted",
    className: "bg-[#dc2626] text-white hover:bg-[#b91c1c]",
  },
  emerald: {
    material: "tinted",
    className: "bg-magga-emerald text-[#052e16] hover:bg-[#34d399]",
  },
  clear: {
    material: "clear",
    className: "text-magga-text",
  },
};

export interface MaggaGlassButtonProps extends Omit<GlassButtonProps, "material"> {
  tone?: MaggaButtonTone;
  material?: GlassButtonProps["material"];
}

export function MaggaGlassButton({
  tone = "gold",
  material,
  className,
  size = "md",
  ...rest
}: MaggaGlassButtonProps) {
  const preset = toneStyles[tone];
  return (
    <GlassButton
      size={size}
      material={material ?? preset.material}
      className={cn(preset.className, maggaFocusClass, className)}
      {...rest}
    />
  );
}

export interface MaggaGlassActionButtonProps extends Omit<GlassActionButtonProps, "material"> {
  tone?: Exclude<MaggaButtonTone, "clear">;
  material?: GlassActionButtonProps["material"];
  children: ReactNode;
}

export function MaggaGlassActionButton({
  tone = "gold",
  material,
  className,
  size = "md",
  ...rest
}: MaggaGlassActionButtonProps) {
  const preset = toneStyles[tone];
  return (
    <GlassActionButton
      size={size}
      material={material ?? preset.material}
      className={cn(preset.className, maggaFocusClass, className)}
      {...rest}
    />
  );
}
