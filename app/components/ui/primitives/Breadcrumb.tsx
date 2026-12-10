import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({
  items,
  className,
}: {
  items: BreadcrumbItem[];
  className?: string;
}) {
  return (
    <nav aria-label="ตำแหน่งหน้าปัจจุบัน" className={cn("mb-3.5", className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-[0.875rem]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li
              key={`${item.label}-${idx}`}
              className="inline-flex items-center gap-1.5"
            >
              {idx > 0 && (
                <ChevronRight
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-magga-text-muted"
                />
              )}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="rounded font-medium text-magga-gold-hover no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={
                    isLast
                      ? "font-semibold text-magga-text"
                      : "text-magga-text-secondary"
                  }
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
