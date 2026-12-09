"use client";

import type { ReactNode } from "react";
import { GlassButton, type GlassButtonProps } from "@/components/liquid-glass/glass-button";
import { GlassActionButton, type GlassActionButtonProps } from "@/components/liquid-glass/glass-action-button";
import { cn } from "@/lib/cn";

export type MaggaButtonTone = "gold" | "neutral" | "danger" | "emerald" | "clear";

const toneStyles: Record<MaggaButtonTone, { material: "tinted" | "clear"; className: string }> = {
  gold: {
    material: "tinted",
    className: "bg-[#d97706] text-[#141416] hover:bg-[#f59e0b]",
  },
  neutral: {
    material: "tinted",
    className: "bg-[#26262c] text-[#f4f4f5] border border-white/15 hover:bg-[#32323a]",
  },
  danger: {
    material: "tinted",
    className: "bg-[#dc2626] text-white hover:bg-[#b91c1c]",
  },
  emerald: {
    material: "tinted",
    className: "bg-[#10b981] text-[#052e16] hover:bg-[#34d399]",
  },
  clear: {
    material: "clear",
    className: "text-[#f4f4f5]",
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
      className={cn(preset.className, className)}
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
      className={cn(preset.className, className)}
      {...rest}
    />
  );
}
