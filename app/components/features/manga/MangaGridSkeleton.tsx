import MangaCardSkeleton from "./MangaCardSkeleton";
import { cn } from "@/lib/cn";

interface MangaGridSkeletonProps {
  count?: number;
  taxonomy?: boolean;
}

export default function MangaGridSkeleton({
  count = 12,
  taxonomy = false,
}: MangaGridSkeletonProps) {
  return (
    <div
      className={cn(
        "grid",
        taxonomy
          ? "grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 md:gap-5 lg:grid-cols-5"
          : "grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4"
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <MangaCardSkeleton key={i} />
      ))}
    </div>
  );
}
