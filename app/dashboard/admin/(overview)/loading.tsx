import { DashboardPageHeader, DashboardStat, DashboardSurface } from "@/app/components/dashboard/system";
import { Skeleton } from "@/app/components/ui/primitives";

const kpiLabels = [
  "มังงะทั้งหมด",
  "ฉบับร่าง",
  "รายการรอตรวจ",
  "ผู้ใช้ทั้งหมด",
  "คอมเมนต์",
  "หมวดหมู่",
  "แท็ก",
];

export default function AdminDashboardLoading() {
  return (
    <div data-skeleton="admin-overview" className="flex flex-col gap-2">
      <DashboardPageHeader
        eyebrow="ADMIN WORKSPACE"
        title="ภาพรวมการดูแลระบบ"
        className="mb-0 [&_h1]:text-[1.75rem]"
      />

      <div className="flex min-h-[40px] flex-wrap items-center gap-2 sm:gap-4">
        <span className="text-sm text-[#a1a1aa]">งานรอดำเนินการ</span>
        {["ฝากลงรอตรวจ", "รายงานคอมเมนต์", "ข้อเสนอ MCP"].map((label) => (
          <div
            key={label}
            className="flex min-h-[40px] items-center gap-2 rounded-lg border border-white/[0.08] bg-[#1e1e22] px-2.5"
          >
            <span className="text-sm text-[#a1a1aa]">{label}</span>
            <Skeleton width={16} height={22} />
          </div>
        ))}
      </div>

      <div
        data-skeleton-kpis
        className="grid grid-cols-12 gap-2 lg:grid-cols-7"
      >
        {kpiLabels.map((label, index) => (
          <div
            key={label}
            className={
              index === 6
                ? "col-span-12 sm:col-span-4 lg:col-span-1"
                : index >= 4
                  ? "col-span-6 sm:col-span-4 lg:col-span-1"
                  : "col-span-6 sm:col-span-3 lg:col-span-1"
            }
          >
            <DashboardStat
              label={label}
              value={
                <span className="flex h-[1.75em] items-center">
                  <Skeleton width={45} height="1em" />
                </span>
              }
              icon={<Skeleton variant="rectangular" width={18} height={18} />}
              compact
            />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <DashboardSurface className="p-2.5">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-[#f4f4f5]">
                เรื่องยอดนิยม 3 อันดับแรก
              </h2>
              <span className="text-xs whitespace-nowrap text-[#a1a1aa]">
                ยอดอ่านสะสม
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[1, 2, 3].map((rank) => (
                <div
                  key={rank}
                  className="min-w-0 rounded-[10px] border border-white/[0.08] bg-[#24242a] p-2"
                >
                  <div className="relative mx-auto aspect-[3/4] w-full max-w-[240px] overflow-hidden rounded-[10px] bg-[#141416] sm:max-w-full lg:max-w-[clamp(120px,calc(75dvh-345px),270px)]">
                    <Skeleton
                      variant="rectangular"
                      className="absolute inset-0 h-full w-full"
                    />
                  </div>
                  <div className="mt-1.5 flex h-[1.4875rem] items-center">
                    <Skeleton width="85%" height={14} />
                  </div>
                  <div className="flex h-[1.4rem] items-center">
                    <Skeleton width={65} height={14} />
                  </div>
                  <div className="mt-1 border-t border-white/[0.08] pt-1">
                    <Skeleton variant="rectangular" width="100%" height={56} />
                  </div>
                </div>
              ))}
            </div>
          </DashboardSurface>
        </div>

        <div className="lg:col-span-5">
          <DashboardSurface className="p-2.5">
            <h2 className="mb-2 text-base font-bold text-[#f4f4f5]">
              อันดับ 4–10
            </h2>
            <div className="flex flex-col gap-1">
              {[4, 5, 6, 7, 8, 9, 10].map((rank) => (
                <div
                  key={rank}
                  className="flex min-h-[62px] items-center gap-2 rounded-lg border border-white/[0.08] bg-[#24242a] px-2 py-0.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <Skeleton width={24} height={18} />
                    <Skeleton
                      variant="rectangular"
                      width={30}
                      height={40}
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex h-[1.4rem] items-center">
                        <Skeleton width="85%" height={14} />
                      </div>
                      <div className="flex h-[1.3125rem] items-center">
                        <Skeleton width={65} height={12} />
                      </div>
                    </div>
                  </div>
                  <div className="w-[108px] shrink-0 sm:w-[128px]">
                    <Skeleton variant="rectangular" width="100%" height={56} />
                  </div>
                </div>
              ))}
            </div>
          </DashboardSurface>
        </div>
      </div>
    </div>
  );
}
