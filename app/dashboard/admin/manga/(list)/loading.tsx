"use client";

import { useSearchParams } from "next/navigation";
import MangaListHeader from "@/app/components/dashboard/MangaListHeader";
import MangaListControls from "../MangaListControls";
import { mangaColumnWidths } from "@/app/components/dashboard/manga-list-layout";
import { adminPageQuery } from "@/lib/admin-pagination";
import { Skeleton } from "@/app/components/ui/primitives";

export default function MangaListLoading() {
  const params = useSearchParams();
  const query = adminPageQuery(Object.fromEntries(params.entries()));

  return (
    <div
      className="flex flex-col gap-5"
      aria-busy="true"
      aria-label="กำลังโหลดรายการมังงะ"
    >
      <MangaListHeader />
      <MangaListControls query={query} hasMore={false} count={0} loading />

      <div className="@container/manga-list min-w-0 rounded-[12px] border border-white/[0.08] bg-[#1e1e22]">
        <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4">
          <Skeleton width={110} height={20} />
          <Skeleton width={100} height={44} variant="rounded" />
        </div>

        {/* Compact skeleton list */}
        <div className="block @[1040px]/manga-list:hidden">
          {Array.from({ length: query.limit }, (_, index) => (
            <div
              key={index}
              className="min-h-[180px] border-b border-white/[0.08] px-3 py-2 last:border-b-0 sm:px-4"
            >
              <div className="flex gap-3">
                <Skeleton
                  variant="rounded"
                  width={60}
                  height={80}
                  className="shrink-0 rounded-[10px]"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <Skeleton width="85%" height={28} />
                  <Skeleton width="55%" height={24} />
                  <Skeleton
                    variant="rounded"
                    width={100}
                    height={24}
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="mt-1 flex min-h-[44px] items-center gap-1.5">
                <Skeleton variant="rounded" width={48} height={24} />
                <Skeleton variant="rounded" width={64} height={24} />
                <Skeleton width={70} height={24} />
              </div>
              <div className="flex min-h-[44px] items-center justify-between">
                <Skeleton width={80} height={42} />
                <Skeleton width={112} height={44} variant="rounded" />
              </div>
            </div>
          ))}
        </div>

        {/* Wide skeleton table */}
        <div className="hidden overflow-x-auto border-t border-white/[0.08] @[1040px]/manga-list:block">
          <table
            className="w-full min-w-[1040px] table-fixed border-collapse [&_tbody_tr]:h-[104px] [&_td]:border-b [&_td]:border-white/[0.08] [&_td]:px-2 [&_td]:py-3 [&_td:first-of-type]:px-0 [&_th]:border-b [&_th]:border-white/[0.08] [&_th]:px-2 [&_th]:py-3 [&_th:first-of-type]:px-0"
            aria-label="กำลังโหลดรายการมังงะ"
          >
            <colgroup>
              {mangaColumnWidths.map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {[
                  "เลือก",
                  "ปก",
                  "ชื่อเรื่อง",
                  "หมวดหมู่",
                  "แท็ก",
                  "สถานะ",
                  "ยอดอ่าน",
                  "จัดการ",
                ].map((label) => (
                  <th
                    key={label}
                    className="text-left text-xs font-semibold text-[#a1a1aa]"
                  >
                    {label === "เลือก" ? null : label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: query.limit }, (_, index) => (
                <tr key={index}>
                  <td />
                  <td>
                    <Skeleton
                      variant="rounded"
                      width={48}
                      height={64}
                      className="rounded-[10px]"
                    />
                  </td>
                  {[0, 1, 2, 3, 4, 5].map((column) => (
                    <td key={column}>
                      {column === 4 ? (
                        <div className="space-y-1">
                          <Skeleton width="60%" height={16} />
                          <Skeleton width="100%" height={56} />
                        </div>
                      ) : (
                        <Skeleton width="80%" height={24} />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <MangaListControls
        query={query}
        hasMore={false}
        count={0}
        loading
        pagination
      />
    </div>
  );
}
