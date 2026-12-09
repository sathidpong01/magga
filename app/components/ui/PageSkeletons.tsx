import { Skeleton } from "@/app/components/ui/primitives";
import MangaGridSkeleton from "@/app/components/features/manga/MangaGridSkeleton";

export function SkeletonLine({
  width = "100%",
  height = 20,
}: {
  width?: number | string;
  height?: number | string;
}) {
  return (
    <Skeleton
      variant="rectangular"
      width={width}
      height={height}
      className="max-w-full rounded"
    />
  );
}

export function HomeSkeleton({
  author,
  resume = true,
}: {
  author?: string;
  resume?: boolean;
}) {
  return (
    <div className="mx-auto max-w-[1536px] px-4 sm:px-6">
      <div className="my-2" data-skeleton="home">
        {author ? (
          <div className="mb-7">
            <SkeletonLine width={220} height={24.64} />
            <div className="mt-3.5 rounded-[10px] border border-white/[0.08] bg-[#1e1e22] p-5 sm:p-6">
              <div className="h-[44.8px] sm:h-[56px]">
                <SkeletonLine width={300} height="100%" />
              </div>
              <div className="mt-2">
                <SkeletonLine width={180} height={24} />
              </div>
              <div className="mt-4">
                <SkeletonLine width={200} height={36} />
              </div>
            </div>
          </div>
        ) : (
          <div className="mb-3">
            <SkeletonLine width={200} height={35} />
            <div className="mt-1 h-[49px] sm:h-[24.5px]">
              <Skeleton variant="rectangular" width="100%" height="100%" className="max-w-[450px]" />
            </div>
          </div>
        )}
        {!author && resume && <div className="magga-continue-slot" aria-hidden="true" />}
        <div className="mx-auto mb-7 h-[62px] max-w-[680px] sm:h-[66px]">
          <Skeleton variant="rectangular" width="100%" height="100%" className="rounded-xl" />
        </div>
        <MangaGridSkeleton />
      </div>
    </div>
  );
}

export function TaxonomySkeleton({ category = false }: { category?: boolean }) {
  return (
    <div className="mx-auto max-w-[1536px] px-4 py-5 sm:px-6 md:py-7" data-skeleton="taxonomy">
      <div className="mb-4">
        <SkeletonLine width={260} height={24.64} />
      </div>
      <div className="mb-7 rounded-[14px] border border-white/[0.08] bg-[#1e1e22] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-[44.8px] w-[280px] max-w-full sm:h-[56px]">
            <Skeleton variant="rectangular" width="100%" height="100%" />
          </div>
          <SkeletonLine width={164} height={32} />
        </div>
        <div className="mt-2">
          <SkeletonLine width={280} height={24.64} />
        </div>
        <div className={`mt-1 ${category ? "h-[49px] sm:h-[24.5px]" : "h-[24.5px]"}`}>
          <Skeleton variant="rectangular" width="100%" height="100%" className="max-w-[400px]" />
        </div>
      </div>
      <MangaGridSkeleton count={10} taxonomy />
    </div>
  );
}

export function AccountSkeleton({ profile = false }: { profile?: boolean }) {
  if (profile) return <ProfileSkeleton />;
  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 sm:px-6 md:py-10" data-skeleton="settings">
      <div className="mb-6">
        <SkeletonLine width={240} height={24} />
      </div>
      <div className="mb-8 flex items-center gap-5 border-b border-white/[0.08] pb-6">
        <Skeleton variant="circular" width={60} height={60} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <SkeletonLine width={230} height={59.5} />
          <div className="mt-1">
            <SkeletonLine width={450} height={40} />
          </div>
        </div>
      </div>
      {[5, 1, 2].map((count, section) => (
        <div key={section} className="mb-6">
          <div className="mb-3">
            <SkeletonLine width={160} height={20} />
          </div>
          <div className="flex flex-col gap-2.5">
            {Array.from({ length: count }, (_, i) => (
              <div
                key={i}
                className="flex min-h-[74px] items-center gap-4 rounded-xl border border-white/[0.08] bg-[#1e1e22] p-4"
              >
                <Skeleton variant="circular" width={40} height={40} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <SkeletonLine width={100} height={16} />
                  <div className="mt-1">
                    <SkeletonLine width="65%" height={24} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReaderHeroSkeleton() {
  return (
    <div className="relative overflow-hidden" data-skeleton="reader-hero">
      <div className="mx-auto max-w-[1200px] px-4 py-4 sm:px-6 md:py-8">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start gap-x-4 gap-y-4 md:grid-cols-[256px_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:gap-x-6 md:gap-y-3">
          <div className="md:row-span-2">
            <div className="aspect-[3/4] w-full max-w-[256px] overflow-hidden rounded-[10px] bg-[#1e1e22]">
              <Skeleton variant="rectangular" width="100%" height="100%" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="mb-2 h-[75.6px] sm:h-[100.8px] md:h-[78.4px]">
              <Skeleton variant="rectangular" width="90%" height="100%" />
            </div>
            <div className="mb-1">
              <SkeletonLine width="65%" height={20} />
            </div>
            <SkeletonLine width={110} height={18} />
            <SkeletonLine width={190} height={24} />
            <div className="my-2 flex flex-wrap gap-2">
              <SkeletonLine width={128} height={44} />
              <SkeletonLine width={44} height={44} />
            </div>
          </div>
          <div className="col-span-full min-w-0 md:col-start-2">
            <div className="mb-2.5 flex flex-wrap gap-2">
              {[50, 55, 60, 55, 50].map((width, index) => (
                <SkeletonLine key={index} width={width} height={32} />
              ))}
            </div>
            <SkeletonLine width={120} height={20} />
            <div className="mt-2 flex gap-2">
              {[92, 108, 80].map((width) => (
                <SkeletonLine key={width} width={width} height={44} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 sm:px-6 md:py-10" data-skeleton="profile">
      <div className="mb-6">
        <SkeletonLine width={240} height={24} />
      </div>
      <div className="mb-6 overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#1e1e22]">
        <div className="px-5 pt-7 pb-6 sm:px-7 sm:pt-7 sm:pb-6">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <Skeleton variant="circular" width={104} height={104} className="shrink-0" />
            <div className="w-full min-w-0 flex-1">
              <SkeletonLine width={230} height={59.5} />
              <div className="mt-1.5">
                <SkeletonLine width={400} height={25} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <SkeletonLine width={140} height={34} />
                <SkeletonLine width={180} height={34} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <SkeletonLine width={380} height={20} />
    </div>
  );
}
