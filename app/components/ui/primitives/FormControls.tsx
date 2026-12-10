import { cn } from "@/lib/cn";

const btnInteraction =
  "outline-none focus-visible:ring-2 focus-visible:ring-magga-gold-hover focus-visible:ring-offset-2 focus-visible:ring-offset-magga-bg active:scale-[0.98]";

export const maggaInputClass =
  "w-full rounded-[10px] border border-magga-border bg-magga-surface-muted px-3.5 py-2.5 text-sm text-magga-text placeholder:text-magga-text-muted outline-none transition hover:border-white/[0.16] focus:border-magga-gold focus:ring-1 focus:ring-magga-gold/40 disabled:cursor-not-allowed disabled:opacity-50";

export const maggaSelectClass =
  "w-full rounded-[10px] border border-magga-border bg-magga-surface-muted px-3.5 py-2.5 text-sm text-magga-text outline-none transition hover:border-white/[0.16] focus:border-magga-gold focus:ring-1 focus:ring-magga-gold/40 disabled:cursor-not-allowed disabled:opacity-50";

export const maggaLabelClass =
  "mb-1.5 block text-xs font-semibold text-magga-text-secondary";

export const maggaSurfaceClass =
  "rounded-[14px] border border-magga-border bg-magga-surface text-magga-text shadow-magga-card";

export const maggaInsetSurfaceClass =
  "rounded-[12px] border border-magga-border bg-magga-surface-alt text-magga-text";

export const maggaIconButtonClass = cn(
  "inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-[10px] border border-transparent text-magga-text-secondary transition hover:bg-white/[0.08] hover:text-magga-text disabled:cursor-not-allowed disabled:opacity-35",
  btnInteraction
);

export const maggaPrimaryBtnClass = cn(
  "inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-magga-gold px-4 py-2 text-sm font-bold text-magga-bg transition hover:bg-magga-gold-hover disabled:cursor-not-allowed disabled:opacity-45",
  btnInteraction
);

export const maggaSecondaryBtnClass = cn(
  "inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-magga-border-strong bg-white/[0.03] px-4 py-2 text-sm font-semibold text-magga-text transition hover:border-magga-gold/50 hover:bg-magga-gold/10 hover:text-magga-gold-hover disabled:cursor-not-allowed disabled:opacity-45",
  btnInteraction
);

export const maggaGhostBtnClass = cn(
  "inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-[10px] px-3.5 py-2 text-sm font-medium text-magga-text-secondary transition hover:bg-white/[0.06] hover:text-magga-text disabled:cursor-not-allowed disabled:opacity-45",
  btnInteraction
);

export const maggaDangerBtnClass = cn(
  "inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-red-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-45",
  btnInteraction
);

export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-magga-border", className)} />;
}
