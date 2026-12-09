"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { AdminPageQuery } from "@/lib/admin-pagination";
import {
  mangaSorts,
  mangaStatuses,
} from "@/app/components/dashboard/manga-list-layout";
import {
  dashboardGhostButtonClass,
  dashboardSecondaryButtonClass,
  dashboardSelectClass,
  dashboardTextFieldClass,
} from "@/app/components/dashboard/system";
import { Chip, MaggaGlassButton } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

export default function MangaListControls({
  query,
  hasMore,
  count,
  pagination = false,
  loading = false,
}: {
  query: AdminPageQuery;
  hasMore: boolean;
  count: number;
  pagination?: boolean;
  loading?: boolean;
}) {
  const router = useRouter(),
    pathname = usePathname(),
    params = useSearchParams();
  const [search, setSearch] = useState(query.search);
  const [transitioning, startTransition] = useTransition();
  const pending = loading || transitioning;

  useEffect(() => setSearch(query.search), [query.search]);

  function navigate(changes: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    // Each new result set starts at the list heading. Edit/return scroll memory is separate.
    startTransition(() => router.push(`${pathname}?${next}`, { scroll: true }));
  }

  if (pagination) {
    return (
      <nav
        aria-label="การแบ่งหน้ามังงะ"
        aria-busy={pending}
        className="flex min-h-[56px] flex-wrap items-center justify-between gap-2"
      >
        <div className="w-[140px]">
          <label
            htmlFor="manga-page-limit"
            className="mb-1 block text-xs text-[#a1a1aa]"
          >
            รายการต่อหน้า
          </label>
          <select
            id="manga-page-limit"
            value={query.limit}
            disabled={pending}
            onChange={(event) =>
              navigate({ limit: event.target.value, page: "1" })
            }
            className={cn(dashboardSelectClass, "min-h-[44px]")}
          >
            {[20, 50].map((limit) => (
              <option key={limit} value={limit}>
                {limit}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pending || query.page <= 1}
            onClick={() => navigate({ page: String(query.page - 1) })}
            className={cn(dashboardSecondaryButtonClass, "min-h-[44px]")}
          >
            ก่อนหน้า
          </button>
          <span className="px-2 text-sm text-[#f4f4f5] tabular-nums">
            หน้า {query.page}
          </span>
          <button
            type="button"
            disabled={pending || !hasMore}
            onClick={() => navigate({ page: String(query.page + 1) })}
            className={cn(dashboardSecondaryButtonClass, "min-h-[44px]")}
          >
            ถัดไป
          </button>
        </div>
      </nav>
    );
  }

  return (
    <div
      data-admin-list-ready={loading ? undefined : true}
      aria-busy={pending}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          navigate({ search, page: "1" });
        }}
        className="flex items-end gap-2"
      >
        <div className="min-w-0 flex-1">
          <label
            htmlFor="manga-list-search"
            className="mb-1 block text-xs text-[#a1a1aa]"
          >
            ค้นหาชื่อเรื่องหรือผู้แต่ง
          </label>
          <input
            id="manga-list-search"
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            maxLength={120}
            disabled={pending}
            placeholder="ค้นหาชื่อเรื่องหรือผู้แต่ง"
            className={cn(dashboardTextFieldClass, "min-h-[44px]")}
          />
        </div>
        <MaggaGlassButton
          type="submit"
          tone="neutral"
          size="md"
          disabled={pending}
          className="min-h-[44px] min-w-[72px] rounded-[10px]"
        >
          ค้นหา
        </MaggaGlassButton>
      </form>

      <div className="mt-3 grid max-w-full grid-cols-2 gap-2 sm:max-w-[440px]">
        <div className="min-w-0">
          <label
            htmlFor="manga-list-status"
            className="mb-1 block text-xs text-[#a1a1aa]"
          >
            สถานะ
          </label>
          <select
            id="manga-list-status"
            value={
              mangaStatuses.some((item) => item.value === query.status)
                ? query.status
                : ""
            }
            disabled={pending}
            onChange={(event) =>
              navigate({ status: event.target.value, page: "1" })
            }
            className={cn(dashboardSelectClass, "min-h-[44px]")}
          >
            {mangaStatuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="manga-list-sort"
            className="mb-1 block text-xs text-[#a1a1aa]"
          >
            เรียงตาม
          </label>
          <select
            id="manga-list-sort"
            value={
              mangaSorts.some((item) => item.value === query.sort)
                ? query.sort
                : ""
            }
            disabled={pending}
            onChange={(event) =>
              navigate({ sort: event.target.value, page: "1" })
            }
            className={cn(dashboardSelectClass, "min-h-[44px]")}
          >
            {mangaSorts.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(query.search || query.status || query.sort) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {query.search && (
            <Chip
              label={`ค้นหา: ${query.search}`}
              className="max-w-full truncate"
            />
          )}
          {query.status && (
            <Chip
              tone="gold"
              label={
                mangaStatuses.find((item) => item.value === query.status)
                  ?.label ?? query.status
              }
            />
          )}
          {query.sort && (
            <Chip
              label={`เรียง: ${mangaSorts.find((item) => item.value === query.sort)?.label ?? query.sort}`}
            />
          )}
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setSearch("");
              navigate({ search: "", status: "", sort: "", page: "1" });
            }}
            className={cn(dashboardGhostButtonClass, "min-h-[44px] text-xs")}
          >
            ล้างตัวกรอง
          </button>
        </div>
      )}

      <p
        role="status"
        className="mt-2 min-h-[28px] text-sm text-[#a1a1aa]"
      >
        {pending
          ? "กำลังโหลดรายการ…"
          : `${count} รายการในหน้านี้ · หน้า ${query.page}`}
      </p>
    </div>
  );
}
