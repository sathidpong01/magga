import { Skeleton } from "@/app/components/ui/primitives";
import { maggaTypography } from "@/lib/design-tokens";

export default function MangaCardSkeleton() {
  return (
    <div className="flex h-full flex-col">
      <div className="relative aspect-[3/4] overflow-hidden rounded-[10px] border border-white/[0.08] bg-[#1e1e22] shadow-[0_4px_12px_rgba(0,0,0,0.3)]">
        <Skeleton
          variant="rectangular"
          width="100%"
          height="100%"
          className="rounded-none bg-white/[0.05]"
        />
        <Skeleton
          variant="rounded"
          width={56}
          height={28}
          className="absolute top-2.5 right-2.5 rounded-[6px] bg-white/[0.08]"
        />
      </div>

      <div className="flex flex-col gap-[3px] px-0.5 pt-2 pb-1">
        <Skeleton
          variant="text"
          width="85%"
          height={maggaTypography.cardTitleHeight}
          className="bg-white/[0.08]"
        />
        <Skeleton
          variant="text"
          width="45%"
          height={maggaTypography.cardAuthorHeight}
          className="bg-white/[0.05]"
        />
        <div
          className="mt-[1px] flex items-center gap-2"
          style={{ minHeight: maggaTypography.cardStatsHeight }}
        >
          <Skeleton
            variant="text"
            width={35}
            height={maggaTypography.cardStatsHeight}
            className="bg-[#d97706]/15"
          />
          <Skeleton
            variant="text"
            width={45}
            height={maggaTypography.cardStatsHeight}
            className="bg-white/[0.06]"
          />
        </div>
      </div>
    </div>
  );
}
