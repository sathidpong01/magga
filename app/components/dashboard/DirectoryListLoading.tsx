"use client";

import { useSearchParams } from "next/navigation";
import { Chip, Skeleton } from "@/app/components/ui/primitives";
import { adminPageQuery } from "@/lib/admin-pagination";
import { cn } from "@/lib/cn";
import DirectoryListHeader from "./DirectoryListHeader";
import DirectoryTableHeader from "./DirectoryTableHeader";
import AdminListControls from "./AdminListControls";
import {
  directoryColumns,
  directoryLabels,
  userSorts,
  userStatuses,
  type DirectoryKind,
} from "./directory-list-layout";
import { dashboardPrimaryButtonClass } from "./system";

export default function DirectoryListLoading({
  kind,
}: {
  kind: DirectoryKind;
}) {
  const query = adminPageQuery(Object.fromEntries(useSearchParams().entries()));
  const labels = directoryLabels[kind];

  return (
    <div
      className={cn(kind === "users" && "flex flex-col gap-5")}
      aria-busy="true"
      aria-label="กำลังโหลดรายการ"
    >
      <DirectoryListHeader kind={kind} />
      <AdminListControls
        query={query}
        hasMore={false}
        count={0}
        loading
        compactSpacing={kind === "users"}
        sorts={kind === "users" ? userSorts : []}
        statuses={kind === "users" ? userStatuses : []}
      />
      <div
        className={cn(
          "overflow-hidden rounded-[10px] border border-white/[0.08]",
          kind === "users" ? "bg-[#17181c]" : "bg-[#1e1e22]"
        )}
      >
        <DirectoryTableHeader kind={kind}>
          {kind === "authors" ? (
            <button
              type="button"
              disabled
              className={dashboardPrimaryButtonClass}
            >
              เพิ่มผู้แต่ง
            </button>
          ) : (
            <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
              <span className="text-xs text-[#a1a1aa]">เฉพาะหน้านี้</span>
              {["แอดมิน", "ระงับ", "คอมเมนต์", "การฝากลง"].map((label) => (
                <Chip
                  key={label}
                  label={`${label} …`}
                  className="min-w-[84px] justify-center"
                />
              ))}
            </div>
          )}
        </DirectoryTableHeader>
        <div className="overflow-x-auto">
          <table
            className={cn(
              "admin-work-table min-[900px]:[&_tbody_tr]:h-[72px] min-[900px]:[&_td]:px-3 min-[900px]:[&_th]:px-3",
              kind === "users" && "min-[900px]:min-w-[1040px]"
            )}
            aria-label="กำลังโหลดข้อมูล"
          >
            <colgroup>
              {directoryColumns[kind].map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b border-white/[0.08] bg-black/20">
                {labels.map((label, index) => (
                  <th
                    key={label}
                    scope="col"
                    className={cn(
                      "py-3 text-xs font-semibold text-[#a1a1aa]",
                      index === labels.length - 1 ? "text-right" : "text-left"
                    )}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: query.limit }, (_, row) => (
                <tr key={row} className="border-b border-white/[0.05]">
                  {labels.map((label, column) => (
                    <td key={label} data-label={label}>
                      {column === labels.length - 1 ? (
                        <div className="flex justify-end gap-1">
                          {[0, 1].map((item) => (
                            <Skeleton
                              key={item}
                              variant="rounded"
                              width={44}
                              height={44}
                            />
                          ))}
                        </div>
                      ) : (
                        <Skeleton
                          variant="rounded"
                          height={column === 0 ? 36 : 28}
                          width={column === 0 ? "80%" : "90%"}
                        />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
