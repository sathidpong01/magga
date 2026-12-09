import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type AlertSeverity = "success" | "error" | "warning" | "info";

const severityClasses: Record<AlertSeverity, string> = {
  success: "border-emerald-500/30 bg-emerald-500/12 text-emerald-200",
  error: "border-red-500/30 bg-red-500/12 text-red-200",
  warning: "border-amber-500/35 bg-amber-500/12 text-amber-200",
  info: "border-sky-500/30 bg-sky-500/12 text-sky-200",
};

const filledSeverityClasses: Record<AlertSeverity, string> = {
  success: "border-emerald-500 bg-emerald-500 text-white",
  error: "border-red-500 bg-red-500 text-white",
  warning: "border-amber-500 bg-amber-500 text-[#141416]",
  info: "border-sky-500 bg-sky-600 text-white",
};

export function Alert({
  severity = "info",
  variant = "standard",
  onClose,
  action,
  icon,
  className,
  children,
}: {
  severity?: AlertSeverity;
  variant?: "standard" | "outlined" | "filled";
  onClose?: () => void;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed",
        variant === "filled" ? filledSeverityClasses[severity] : severityClasses[severity],
        className
      )}
    >
      {icon !== false && icon ? <span className="mt-0.5 shrink-0">{icon}</span> : null}
      <div className="min-w-0 flex-1">{children}</div>
      {action ? <div className="shrink-0">{action}</div> : null}
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดการแจ้งเตือน"
          className="ml-1 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-75 transition hover:bg-white/10 hover:opacity-100"
        >
          <span aria-hidden="true">×</span>
        </button>
      ) : null}
    </div>
  );
}
