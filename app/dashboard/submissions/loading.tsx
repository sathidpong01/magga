import {
  DashboardPageHeader,
  DashboardSurface,
} from "@/app/components/dashboard/system";
import { maggaRadii } from "@/lib/design-tokens";
import { SkeletonLine } from "@/app/components/ui/PageSkeletons";
import { Skeleton } from "@/app/components/ui/primitives";

export default function Loading() {
  return (
    <div data-skeleton="my-submissions" aria-busy="true">
      <DashboardPageHeader
        eyebrow="MY SUBMISSIONS"
        title="รายการฝากลงของฉัน"
        description="ติดตามสถานะเรื่องที่ส่งเข้ามา แก้ไขรายการที่ยังไม่ผ่าน และเปิดดูเรื่องที่เผยแพร่แล้วได้จากที่เดียว"
      >
        <SkeletonLine width={166} height={44} />
      </DashboardPageHeader>
      <div className="my-4 flex items-center gap-2">
        <Skeleton variant="rounded" width={82} height={40} />
        <Skeleton variant="rounded" width={54} height={24} />
        <Skeleton variant="rounded" width={68} height={40} />
      </div>
      <div className="grid grid-cols-1 gap-5">
        {[1, 2, 3].map((i) => (
          <DashboardSurface key={i} className="p-5 md:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="aspect-[3/4] w-[150px] shrink-0 self-center overflow-hidden sm:w-[105px]" style={{borderRadius:maggaRadii.card}}>
                <Skeleton variant="rectangular" width="100%" height="100%" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <SkeletonLine width="65%" height={26} />
                <SkeletonLine width={180} height={20} />
                <SkeletonLine width="85%" height={20} />
              </div>
            </div>
          </DashboardSurface>
        ))}
      </div>
    </div>
  );
}
