"use client";

import { SearchX } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { MaggaGlassButton } from "@/app/components/ui/primitives";

interface EmptyStateProps {
  title?: string;
  description?: string;
  showClearFilters?: boolean;
}

function EmptyStateContent({
  title = "ไม่พบผลลัพธ์",
  description = "ลองปรับตัวกรองหรือค้นหาด้วยคำอื่น",
  showClearFilters = true,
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
      <div className="mb-6 flex h-[120px] w-[120px] items-center justify-center rounded-full bg-white/[0.03]">
        <SearchX aria-hidden="true" className="h-[60px] w-[60px] text-white/20" />
      </div>

      <h2 className="mb-2 text-2xl font-semibold text-magga-gold">
        {title}
      </h2>

      <p className="mb-6 max-w-[400px] text-base text-magga-text-secondary">
        {description}
      </p>

      {showClearFilters && hasFilters && (
        <MaggaGlassButton
          tone="neutral"
          size="md"
          onClick={handleClearFilters}
          className="rounded-[10px] border-amber-400/50 bg-transparent text-magga-gold hover:border-magga-gold hover:bg-amber-400/10"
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
