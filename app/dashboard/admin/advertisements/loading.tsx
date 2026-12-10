import { Skeleton } from "@/app/components/ui/primitives";
import {
  dashboardPrimaryButtonClass,
  dashboardSelectClass,
  dashboardTableContainerClass,
  dashboardTextFieldClass,
} from "@/app/components/dashboard/system";
import { advertisementsColumns } from "@/app/components/dashboard/moderation-list-layout";
import { cn } from "@/lib/cn";

export default function Loading() {
  return (
    <div data-skeleton="advertisements" aria-busy="true">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[1.75rem] leading-[1.75] font-bold text-[#f4f4f5] sm:text-[2.125rem]">
          จัดการโฆษณา
        </h1>
        <button
          type="button"
          disabled
          className={cn(dashboardPrimaryButtonClass, "h-[44px] px-5")}
        >
          <span className="md:hidden">เพิ่ม</span>
          <span className="hidden md:inline">สร้างโฆษณา</span>
        </button>
      </div>

      <div className="mb-4 flex min-h-[56px] flex-wrap items-center gap-3">
        <Skeleton variant="rounded" width={44} height={44} className="shrink-0" />
        <div className="min-w-[200px] flex-1">
          <input
            type="text"
            disabled
            placeholder="ค้นหาโฆษณา"
            aria-label="ค้นหาโฆษณา"
            className={cn(dashboardTextFieldClass, "min-h-[44px]")}
          />
        </div>
        {["สถานะ", "ตำแหน่ง", "อุปกรณ์"].map((label) => (
          <div key={label} className="w-full sm:w-[155px]">
            <select
              disabled
              aria-label={label}
              value="all"
              className={cn(dashboardSelectClass, "min-h-[44px]")}
            >
              <option value="all">
                {label === "สถานะ"
                  ? "ทุกสถานะ"
                  : label === "ตำแหน่ง"
                    ? "ทุกตำแหน่ง"
                    : "ทุกอุปกรณ์"}
              </option>
            </select>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 md:hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="flex gap-3 rounded-[10px] border border-white/[0.08] bg-[#1e1e22] p-3"
          >
            <Skeleton
              variant="rounded"
              width={64}
              height={64}
              className="shrink-0"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton variant="rounded" height={22} />
              <Skeleton variant="rounded" width="80%" height={20} />
              <Skeleton variant="rounded" width="70%" height={24} />
              <Skeleton variant="rounded" width="90%" height={36} />
            </div>
          </div>
        ))}
      </div>

      <div
        className={cn(
          dashboardTableContainerClass,
          "hidden overflow-x-auto md:block"
        )}
      >
        <table className="w-full min-w-[920px] table-fixed border-collapse">
          <colgroup>
            {advertisementsColumns.map((width, i) => (
              <col key={i} style={{ width }} />
            ))}
          </colgroup>
          <thead>
            <tr className="border-b border-white/[0.06] bg-white/[0.02]">
              {["เฟรม", "ชื่อ", "ประเภท", "ตำแหน่ง", "เปิดใช้งาน", "จัดการ"].map(
                (h, index) => (
                  <th
                    key={h}
                    className={cn(
                      "px-4 py-4 text-xs font-semibold text-[#a1a1aa]",
                      index === 5 ? "text-right" : "text-left"
                    )}
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 6 }, (_, i) => (
              <tr key={i} className="border-b border-white/[0.05]">
                {[60, "80%", 80, 90, 44, 120].map((width, col) => (
                  <td key={col} className="px-4 py-3">
                    <Skeleton
                      variant="rounded"
                      width={width}
                      height={col === 0 ? 60 : 24}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
