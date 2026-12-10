import Link from "next/link";
import type { HTMLAttributes, ReactNode } from "react";
import { maggaColors } from "@/lib/design-tokens";
import { cn } from "@/lib/cn";

export const dashboardTokens = {
  bg: maggaColors.background,
  surface: maggaColors.surface,
  surfaceAlt: "#24242a",
  surfaceMuted: "#17181c",
  border: "rgba(255,255,255,0.08)",
  borderStrong: "rgba(255,255,255,0.14)",
  text: maggaColors.textPrimary,
  textMuted: maggaColors.textSecondary,
  textSoft: "#9ca3af",
  accent: maggaColors.archiveGold,
  accentStrong: maggaColors.archiveGoldHover,
  accentSoft: "rgba(217, 119, 6, 0.12)",
  success: maggaColors.trustEmerald,
  warning: maggaColors.archiveGoldHover,
  danger: maggaColors.dangerRed,
  info: "#38bdf8",
};

export const dashboardRadii = {
  surface: "14px",
  inset: "12px",
  field: "10px",
  button: "10px",
  compact: "8px",
  badge: "9999px",
};

export const dashboardSurfaceClass =
  "rounded-[14px] border border-white/[0.08] bg-[#1e1e22] text-[#f4f4f5] shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)]";

export const dashboardInsetSurfaceClass =
  "rounded-[12px] border border-white/[0.08] bg-[#24242a] text-[#f4f4f5]";

export const dashboardTextFieldClass =
  "w-full rounded-[10px] border border-white/[0.08] bg-[#17181c] px-3.5 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a] outline-none transition hover:border-white/[0.14] focus:border-[#d97706] focus:ring-1 focus:ring-[#d97706]/40 disabled:cursor-not-allowed disabled:opacity-50";

export const dashboardSelectClass =
  "w-full rounded-[10px] border border-white/[0.08] bg-[#17181c] px-3.5 py-2.5 text-sm text-[#f4f4f5] outline-none transition hover:border-white/[0.14] focus:border-[#d97706] focus:ring-1 focus:ring-[#d97706]/40 disabled:cursor-not-allowed disabled:opacity-50";

export const dashboardPrimaryButtonClass =
  "inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-gradient-to-br from-[#f59e0b] to-[#d97706] px-4.5 py-2 text-sm font-bold text-[#120d00] shadow-[0_10px_28px_rgba(251,191,36,0.18)] transition hover:from-[#fbbf24] hover:to-[#f59e0b] disabled:cursor-not-allowed disabled:opacity-45";

export const dashboardSecondaryButtonClass =
  "inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-white/[0.14] bg-white/[0.02] px-4 py-2 text-sm font-semibold text-[#f4f4f5] transition hover:border-[#d97706]/50 hover:bg-[#d97706]/10 hover:text-[#d97706] disabled:cursor-not-allowed disabled:opacity-45";

export const dashboardGhostButtonClass =
  "inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[10px] px-3.5 py-2 text-sm font-medium text-[#a1a1aa] transition hover:bg-white/[0.06] hover:text-[#f4f4f5] disabled:cursor-not-allowed disabled:opacity-45";

export const dashboardDangerButtonClass =
  "inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#ef4444] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#dc2626] disabled:cursor-not-allowed disabled:opacity-45";

export const dashboardTableContainerClass =
  "overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#1e1e22] text-[#f4f4f5]";

export const dashboardTableHeadCellClass =
  "border-b border-white/[0.08] bg-white/[0.02] px-3 py-3 text-left text-[0.78rem] font-semibold tracking-[0.02em] text-[#a1a1aa]";

export const dashboardTableRowClass =
  "border-b border-white/[0.05] transition-colors hover:bg-white/[0.02]";

type HeaderAction = {
  href?: string;
  label: string;
  onClick?: () => void;
  variant?: "contained" | "outlined" | "text";
};

export function DashboardPageHeader({
  eyebrow,
  title,
  description,
  action,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: HeaderAction;
  children?: ReactNode;
  className?: string;
}) {
  const actionBtnClass =
    action?.variant === "outlined"
      ? dashboardSecondaryButtonClass
      : action?.variant === "text"
        ? dashboardGhostButtonClass
        : dashboardPrimaryButtonClass;

  const actionNode = action ? (
    action.href ? (
      <Link href={action.href} prefetch={false} className={cn(actionBtnClass, "no-underline")}>
        {action.label}
      </Link>
    ) : (
      <button type="button" onClick={action.onClick} className={actionBtnClass}>
        {action.label}
      </button>
    )
  ) : null;

  return (
    <div
      className={cn(
        "mb-7 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end",
        className
      )}
    >
      <div>
        {eyebrow ? (
          <p className="mb-1 text-[0.78rem] font-bold tracking-[0.06em] text-[#d97706] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-[1.75rem] leading-[1.75] font-bold text-[#f4f4f5] sm:text-[2.125rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-[720px] text-[0.9rem] leading-[1.75] text-[#a1a1aa]">
            {description}
          </p>
        ) : null}
      </div>
      {children || actionNode ? (
        <div className="flex flex-wrap items-center gap-2.5">
          {children}
          {actionNode}
        </div>
      ) : null}
    </div>
  );
}

export function DashboardSurface({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  const hasCustomPadding = Boolean(
    className && /(^|\s)!?p([xytrbl])?-/.test(className)
  );
  return (
    <div
      className={cn(dashboardSurfaceClass, !hasCustomPadding && "p-6", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function DashboardSectionTitle({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="mb-0.5 text-[1.05rem] font-bold text-[#f4f4f5]">{title}</h2>
      {description ? (
        <p className="text-[0.85rem] leading-[1.75] text-[#9ca3af]">{description}</p>
      ) : null}
    </div>
  );
}

export function DashboardStat({
  label,
  value,
  icon,
  href,
  compact = false,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  href?: string;
  compact?: boolean;
}) {
  const content = (
    <DashboardSurface
      className={cn(
        "flex h-full flex-col justify-between transition duration-200",
        compact ? "p-3" : "p-5",
        href && "hover:-translate-y-0.5 hover:border-[#d97706]/35 hover:shadow-[0_6px_20px_-4px_rgba(0,0,0,0.4)]"
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between gap-2",
          compact ? "mb-1.5" : "mb-3"
        )}
      >
        <span
          className={cn(
            "truncate font-medium tracking-[0.01em] text-[#a1a1aa]",
            compact ? "text-[0.78rem]" : "text-[0.85rem]"
          )}
        >
          {label}
        </span>
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-[10px] bg-[#d97706]/12 text-[#d97706]",
            compact ? "h-[30px] w-[30px] [&_svg]:h-[18px] [&_svg]:w-[18px]" : "h-9 w-9 [&_svg]:h-[22px] [&_svg]:w-[22px]"
          )}
        >
          {icon}
        </span>
      </div>
      <div
        className={cn(
          "leading-[1.75] font-bold text-[#f4f4f5] tabular-nums",
          compact ? "text-[1.35rem] md:text-[1.5rem]" : "text-[1.75rem] md:text-[2rem]"
        )}
      >
        {typeof value === "number" ? value.toLocaleString() : value}
      </div>
    </DashboardSurface>
  );

  return href ? (
    <Link href={href} prefetch={false} className="block h-full no-underline">
      {content}
    </Link>
  ) : (
    content
  );
}

export function DashboardEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <DashboardSurface className="px-6 py-14 text-center md:px-10">
      <h3 className="mb-2 text-lg font-semibold text-[#f4f4f5]">{title}</h3>
      <p className="mx-auto max-w-[520px] leading-[1.75] text-[#a1a1aa]">{description}</p>
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </DashboardSurface>
  );
}

export function DashboardStatusBadge({
  status,
}: {
  status: string | null | undefined;
}) {
  const normalized = (status || "").toUpperCase();
  const statusMap: Record<string, { label: string; className: string }> = {
    PENDING: {
      label: "รอตรวจ",
      className: "border-[#d97706]/30 bg-[#d97706]/12 text-[#d97706]",
    },
    UNDER_REVIEW: {
      label: "กำลังตรวจ",
      className: "border-[#f59e0b]/30 bg-[#f59e0b]/12 text-[#f59e0b]",
    },
    APPROVED: {
      label: "อนุมัติแล้ว",
      className: "border-[#10b981]/30 bg-[#10b981]/12 text-[#10b981]",
    },
    REJECTED: {
      label: "ไม่ผ่าน",
      className: "border-[#ef4444]/30 bg-[#ef4444]/12 text-[#ef4444]",
    },
    ACTIVE: {
      label: "เปิดใช้งาน",
      className: "border-[#10b981]/30 bg-[#10b981]/12 text-[#10b981]",
    },
    INACTIVE: {
      label: "ปิดใช้งาน",
      className: "border-white/12 bg-white/[0.06] text-[#a1a1aa]",
    },
    HIDDEN: {
      label: "ซ่อนอยู่",
      className: "border-white/12 bg-white/[0.06] text-[#a1a1aa]",
    },
    PUBLISHED: {
      label: "เผยแพร่แล้ว",
      className: "border-[#38bdf8]/30 bg-[#38bdf8]/12 text-[#38bdf8]",
    },
    BANNED: {
      label: "ระงับอยู่",
      className: "border-[#ef4444]/30 bg-[#ef4444]/12 text-[#ef4444]",
    },
  };

  const config = statusMap[normalized] || {
    label: status || "ไม่ทราบสถานะ",
    className: "border-white/12 bg-white/[0.06] text-[#a1a1aa]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs leading-[1.75] font-semibold tracking-[0.01em] whitespace-nowrap",
        config.className
      )}
    >
      {config.label}
    </span>
  );
}
