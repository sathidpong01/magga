import {
  DashboardPageHeader,
  DashboardSurface,
} from "@/app/components/dashboard/system";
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
        <SkeletonLine width={166} height={40} />
      </DashboardPageHeader>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <DashboardSurface key={i} className="p-5">
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="h-[200px] w-full shrink-0 overflow-hidden rounded-[10px] sm:h-[140px] sm:w-[105px]">
                <Skeleton variant="rectangular" width="100%" height="100%" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <SkeletonLine width="90%" height={24} />
                <SkeletonLine width="70%" height={20} />
                <SkeletonLine width={180} height={28} />
                <SkeletonLine width="80%" height={20} />
              </div>
            </div>
          </DashboardSurface>
        ))}
      </div>
    </div>
  );
}
