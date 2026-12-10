"use client";

import { SearchX } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { MaggaGlassButton } from "@/app/components/ui/primitives";

interface EmptyStateProps {
  title?: string;
  description?: string;
  showClearFilters?: boolean;
  actionHref?: string;
  actionLabel?: string;
}

function EmptyStateContent({
  title = "ไม่พบผลลัพธ์",
  description = "ลองปรับตัวกรองหรือค้นหาด้วยคำอื่น",
  showClearFilters = true,
  actionHref,
  actionLabel,
}: EmptyStateProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const hasFilters = [
    "search",
    "category",
    "categoryId",
    "tags",
    "tag",
    "author",
    "sort",
  ].some((key) => Boolean(searchParams.get(key)));

  const handleClearFilters = () => {
    router.push("/");
  };

  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
      <div className="mb-6 flex h-[112px] w-[112px] items-center justify-center rounded-full border border-magga-border bg-magga-surface-muted shadow-magga-card">
        <SearchX aria-hidden="true" className="h-12 w-12 text-magga-text-muted" />
      </div>

      <h2 className="mb-2 text-2xl font-bold leading-[1.35] text-magga-text">
        {title}
      </h2>

      <p className="mb-6 max-w-[420px] text-sm leading-[1.75] text-magga-text-secondary">
        {description}
      </p>

      {actionHref && actionLabel && (
        <MaggaGlassButton
          asChild
          tone="gold"
          size="md"
          className="rounded-[10px]"
        >
          <Link href={actionHref} className="no-underline">
            {actionLabel}
          </Link>
        </MaggaGlassButton>
      )}

      {showClearFilters && hasFilters && (
        <MaggaGlassButton
          tone="neutral"
          size="md"
          onClick={handleClearFilters}
          className="rounded-[10px] border-magga-gold-border bg-magga-surface text-magga-gold-hover hover:border-magga-gold hover:bg-magga-gold-soft"
        >
          ล้างตัวกรอง
        </MaggaGlassButton>
      )}
    </div>
  );
}

export default function EmptyState(props: EmptyStateProps) {
  return (
    <Suspense fallback={<div className="py-20" />}>
      <EmptyStateContent {...props} />
    </Suspense>
  );
}
