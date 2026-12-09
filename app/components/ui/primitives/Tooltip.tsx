import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Tooltip({
  title,
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  if (!title) return <>{children}</>;
  return (
    <span title={title} className={cn("inline-flex items-center", className)}>
      {children}
    </span>
  );
}
