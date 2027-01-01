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
        "grid content-start",
        taxonomy
          ? "grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5"
          : "grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6"
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <MangaCardSkeleton key={i} />
      ))}
    </div>
  );
}
