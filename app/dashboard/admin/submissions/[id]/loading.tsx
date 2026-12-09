import { Skeleton } from "@/app/components/ui/primitives";
import { dashboardSurfaceClass } from "@/app/components/dashboard/system";
import { cn } from "@/lib/cn";

export default function SubmissionDetailLoading() {
  return (
    <div className="mx-auto max-w-[1400px]" aria-busy="true">
      {/* Header Card */}
      <div className={cn(dashboardSurfaceClass, "mb-6 p-6")}>
        <Skeleton
          variant="text"
          width={120}
          height={28}
          className="mb-4 rounded bg-white/[0.06]"
        />

        <div className="flex flex-wrap items-start gap-6 md:flex-nowrap">
          {/* Cover Thumbnail 3:4 */}
          <Skeleton
            variant="rectangular"
            width={120}
            height={160}
            className="shrink-0 rounded-[10px] bg-white/[0.06]"
          />

          {/* Title & Meta */}
          <div className="min-w-0 max-w-full flex-1 basis-full sm:basis-0">
            <Skeleton
              variant="text"
              width="min(100%, 340px)"
              height={44}
              className="mb-2 rounded-md bg-white/[0.08]"
            />
            <div className="mb-4 flex items-center gap-4">
              <Skeleton
                variant="rectangular"
                width={80}
                height={26}
                className="rounded-md bg-white/[0.06]"
              />
              <Skeleton
                variant="text"
                width={180}
                height={20}
                className="rounded bg-white/[0.05]"
              />
            </div>
            <div className="flex gap-2">
              {[1, 2, 3].map((i) => (
                <Skeleton
                  key={i}
                  variant="rectangular"
                  width={65}
                  height={24}
                  className="rounded-full bg-white/[0.05]"
                />
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex shrink-0 gap-3">
            <Skeleton
              variant="rectangular"
              width={100}
              height={40}
              className="rounded-[10px] bg-white/[0.07]"
            />
            <Skeleton
              variant="rectangular"
              width={100}
              height={40}
              className="rounded-[10px] bg-white/[0.07]"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="lg:col-span-8">
          {/* Description Card */}
          <div className={cn(dashboardSurfaceClass, "mb-6 p-6")}>
            <Skeleton
              variant="text"
              width={150}
              height={28}
              className="mb-4 rounded-md bg-white/[0.08]"
            />
            <Skeleton
              variant="text"
              width="100%"
              height={20}
              className="mb-1 rounded bg-white/[0.05]"
            />
            <Skeleton
              variant="text"
              width="80%"
              height={20}
              className="mb-1 rounded bg-white/[0.05]"
            />
            <Skeleton
              variant="text"
              width="60%"
              height={20}
              className="rounded bg-white/[0.05]"
            />
          </div>

          {/* Pages Preview */}
          <div className={cn(dashboardSurfaceClass, "p-6")}>
            <Skeleton
              variant="text"
              width={180}
              height={28}
              className="mb-6 rounded-md bg-white/[0.08]"
            />
            <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <Skeleton
                  key={i}
                  variant="rectangular"
                  className="aspect-[3/4] h-auto w-full rounded-lg bg-white/[0.06]"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4">
          {/* Submitter Card */}
          <div className={cn(dashboardSurfaceClass, "mb-6 p-6")}>
            <Skeleton
              variant="text"
              width={120}
              height={28}
              className="mb-4 rounded-md bg-white/[0.08]"
            />
            <div className="flex items-center gap-4">
              <Skeleton
                variant="circular"
                width={52}
                height={52}
                className="bg-white/[0.06]"
              />
              <div>
                <Skeleton
                  variant="text"
                  width={110}
                  height={22}
                  className="mb-1 rounded bg-white/[0.08]"
                />
                <Skeleton
                  variant="text"
                  width={140}
                  height={18}
                  className="rounded bg-white/[0.05]"
                />
              </div>
            </div>
          </div>

          {/* Cover Card */}
          <div className={cn(dashboardSurfaceClass, "p-6")}>
            <Skeleton
              variant="text"
              width={100}
              height={28}
              className="mb-4 rounded-md bg-white/[0.08]"
            />
            <Skeleton
              variant="rectangular"
              className="aspect-[3/4] h-auto w-full rounded-[10px] bg-white/[0.06]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
