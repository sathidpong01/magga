"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import type { AdminPageQuery } from "@/lib/admin-pagination";
import { cn } from "@/lib/cn";
import {
  dashboardGhostButtonClass,
  dashboardPrimaryButtonClass,
  dashboardSecondaryButtonClass,
  dashboardSelectClass,
  dashboardTextFieldClass,
} from "./system";

/** The URL is the list state. Typing never triggers a server navigation. */
export default function AdminListControls({
  query,
  hasMore,
  count,
  sorts = [],
  statuses = [],
  loading = false,
  compactSpacing = false,
}: {
  query: AdminPageQuery;
  hasMore: boolean;
  count: number;
  sorts?: { value: string; label: string }[];
  statuses?: { value: string; label: string }[];
  loading?: boolean;
  compactSpacing?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const idPrefix = useId();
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
    startTransition(() =>
      router.push(`${pathname}?${next}`, { scroll: false })
    );
  }

  return (
    <div
      data-admin-list-ready={loading ? undefined : true}
      aria-busy={pending}
      className={cn("min-h-[100px]", compactSpacing ? "my-0" : "my-4")}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          navigate({ search, page: "1" });
        }}
        className="flex flex-wrap items-end gap-2.5"
      >
        <div className="min-w-[220px] flex-1">
          <label
            htmlFor={`${idPrefix}-search`}
            className="mb-1 block text-xs font-medium text-[#a1a1aa]"
          >
            ค้นหารายการทั้งหมด
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717a]"
            />
            <input
              id={`${idPrefix}-search`}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              maxLength={120}
              disabled={pending}
              placeholder="พิมพ์คำค้นหา..."
              className={cn(dashboardTextFieldClass, "min-h-[42px] py-2 pl-9")}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className={cn(dashboardPrimaryButtonClass, "min-h-[42px] px-4")}
        >
          ค้นหา
        </button>

        {query.search && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setSearch("");
              navigate({ search: "", page: "1" });
            }}
            className={cn(dashboardGhostButtonClass, "min-h-[42px] px-3")}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            ล้างค้นหา
          </button>
        )}

        {statuses.length > 0 && (
          <div className="min-w-[140px]">
            <label
              htmlFor={`${idPrefix}-status`}
              className="mb-1 block text-xs font-medium text-[#a1a1aa]"
            >
              สถานะ
            </label>
            <select
              id={`${idPrefix}-status`}
              value={
                statuses.some((status) => status.value === query.status)
                  ? query.status
                  : statuses[0].value
              }
              disabled={pending}
              onChange={(e) => navigate({ status: e.target.value, page: "1" })}
              className={cn(dashboardSelectClass, "min-h-[42px] py-2")}
            >
              {statuses.map((s) => (
                <option
                  key={s.value}
                  value={s.value}
                  className="bg-[#17181c] text-[#f4f4f5]"
                >
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {sorts.length > 0 && (
          <div className="min-w-[150px]">
            <label
              htmlFor={`${idPrefix}-sort`}
              className="mb-1 block text-xs font-medium text-[#a1a1aa]"
            >
              เรียงตาม
            </label>
            <select
              id={`${idPrefix}-sort`}
              value={
                sorts.some((s) => s.value === query.sort)
                  ? query.sort
                  : sorts[0].value
              }
              disabled={pending}
              onChange={(e) => navigate({ sort: e.target.value, page: "1" })}
              className={cn(dashboardSelectClass, "min-h-[42px] py-2")}
            >
              {sorts.map((s) => (
                <option
                  key={s.value}
                  value={s.value}
                  className="bg-[#17181c] text-[#f4f4f5]"
                >
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="min-w-[130px]">
          <label
            htmlFor={`${idPrefix}-limit`}
            className="mb-1 block text-xs font-medium text-[#a1a1aa]"
          >
            รายการต่อหน้า
          </label>
          <select
            id={`${idPrefix}-limit`}
            value={String(query.limit)}
            disabled={pending}
            onChange={(e) => navigate({ limit: e.target.value, page: "1" })}
            className={cn(dashboardSelectClass, "min-h-[42px] py-2")}
          >
            <option value="20" className="bg-[#17181c] text-[#f4f4f5]">
              20
            </option>
            <option value="50" className="bg-[#17181c] text-[#f4f4f5]">
              50
            </option>
          </select>
        </div>
      </form>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <p role="status" className="min-h-[24px] flex-1 text-sm text-[#a1a1aa]">
          {pending
            ? "กำลังโหลด…"
            : `หน้า ${query.page} · ${count} รายการในหน้านี้`}
        </p>
        <button
          type="button"
          disabled={pending || query.page <= 1}
          onClick={() => navigate({ page: String(query.page - 1) })}
          className={cn(dashboardSecondaryButtonClass, "min-h-[40px] px-3")}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          ก่อนหน้า
        </button>
        <button
          type="button"
          disabled={pending || !hasMore}
          onClick={() => navigate({ page: String(query.page + 1) })}
          className={cn(dashboardSecondaryButtonClass, "min-h-[40px] px-3")}
        >
          ถัดไป
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
