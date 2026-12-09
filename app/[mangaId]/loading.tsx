import { MangaReaderSkeleton } from "./loading-skeletons";
import { ReaderHeroSkeleton } from "@/app/components/ui/PageSkeletons";

export default function MangaLoading() {
  return (
    <div className="min-h-screen bg-magga-bg pb-16">
      <ReaderHeroSkeleton />
      <div className="mx-auto mt-4 max-w-[1200px] px-0 lg:px-6">
        <MangaReaderSkeleton />
      </div>
    </div>
  );
}
