"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, Eye, RefreshCw } from "lucide-react";
import { authFetch } from "@/lib/auth-fetch";
import { normalizeSubmissionStatus } from "@/lib/submission-status";
import { submissionsColumns } from "@/app/components/dashboard/moderation-list-layout";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import { cn } from "@/lib/cn";
import {
  dashboardSurfaceClass,
  dashboardTableContainerClass,
  dashboardTableHeadCellClass,
  dashboardTableRowClass,
} from "@/app/components/dashboard/system";
import {
  Alert,
  Chip,
  MaggaGlassButton,
  Pagination,
  Skeleton,
  Tooltip,
  maggaInputClass,
} from "@/app/components/ui/primitives";

export type AdminSubmission = {
  id: string;
  title: string;
  status: string;
  submittedAt: string;
  coverImage: string;
  user: {
    name: string | null;
    username: string | null;
    email: string | null;
  };
};

type SubmissionStatusTab =
  | "ALL"
  | "PENDING"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED";

const STATUS_TABS = [
  { value: "ALL" as const, label: "ทั้งหมด" },
  { value: "PENDING" as const, label: "รอพิจารณา" },
  { value: "UNDER_REVIEW" as const, label: "กำลังตรวจสอบ" },
  { value: "APPROVED" as const, label: "อนุมัติแล้ว" },
  { value: "REJECTED" as const, label: "ปฏิเสธ" },
];

export default function SubmissionsManager({
  initialSubmissions,
  initialTotalPages,
  initialStatus = "ALL",
  initialPage = 1,
  initialSearch = "",
  initialLoading = false,
}: {
  initialSubmissions: AdminSubmission[];
  initialTotalPages: number;
  initialStatus?: string;
  initialPage?: number;
  initialSearch?: string;
  initialLoading?: boolean;
}) {
  const searchParams = useSearchParams();
  const statusFilter = normalizeSubmissionStatus(
    searchParams.get("status")
  ) as SubmissionStatusTab;
  const [submissions, setSubmissions] =
    useState<AdminSubmission[]>(initialSubmissions);
  const [loading, setLoading] = useState(initialLoading);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const hasMountedRef = useRef(false);
  const activeRequest = useRef<AbortController | null>(null);
  const [fetchError, setFetchError] = useState("");

  const previousStatus = useRef(statusFilter);
  useEffect(() => {
    if (previousStatus.current !== statusFilter) {
      previousStatus.current = statusFilter;
      setPage(1);
    }
  }, [statusFilter]);

  useEffect(() => {
    if (search === debouncedSearch) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  const fetchSubmissions = useCallback(async () => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setFetchError("");
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "10",
        status: statusFilter,
      });
      if (debouncedSearch) params.append("search", debouncedSearch);

      const res = await authFetch(`/api/admin/submissions?${params}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      if (controller.signal.aborted || activeRequest.current !== controller)
        return;
      setSubmissions(data.submissions);
      setTotalPages(data.pagination.pages);
    } catch {
      if (!controller.signal.aborted && activeRequest.current === controller)
        setFetchError("ไม่สามารถโหลดรายการได้ กรุณาลองรีเฟรชอีกครั้ง");
    } finally {
      if (!controller.signal.aborted && activeRequest.current === controller)
        setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  useEffect(() => {
    if (initialLoading) return;
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (
        statusFilter === initialStatus &&
        page === initialPage &&
        debouncedSearch === initialSearch
      )
        return;
    }

    void fetchSubmissions();
    return () => activeRequest.current?.abort();
  }, [
    fetchSubmissions,
    initialStatus,
    initialLoading,
    statusFilter,
    initialPage,
    initialSearch,
    page,
    debouncedSearch,
  ]);

  useEffect(() => () => activeRequest.current?.abort(), []);

  const handleStatusChange = (newValue: SubmissionStatusTab) => {
    const params = new URLSearchParams(searchParams.toString());
    const status = normalizeSubmissionStatus(newValue);
    if (status === "ALL") params.delete("status");
    else params.set("status", status);
    window.history.pushState(
      null,
      "",
      `${window.location.pathname}${params.size ? `?${params}` : ""}`
    );
    setPage(1);
  };

  useEffect(() => {
    if (initialLoading) return;
    const params = new URLSearchParams(location.search);
    params.set("page", String(page));
    if (debouncedSearch) params.set("search", debouncedSearch);
    else params.delete("search");
    history.replaceState(history.state, "", location.pathname + "?" + params);
  }, [initialLoading, page, debouncedSearch]);

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "อนุมัติแล้ว";
      case "REJECTED":
        return "ปฏิเสธ";
      case "UNDER_REVIEW":
        return "กำลังตรวจสอบ";
      case "PENDING":
        return "รอพิจารณา";
      default:
        return status;
    }
  };

  const getStatusTone = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "emerald" as const;
      case "REJECTED":
        return "danger" as const;
      case "PENDING":
        return "gold" as const;
      default:
        return "default" as const;
    }
  };

  return (
    <div
      data-admin-list-ready={initialLoading ? undefined : true}
      aria-busy={loading}
    >
      <fieldset
        disabled={initialLoading}
        className="m-0 min-w-0 border-0 p-0"
      >
        {fetchError && (
          <Alert severity="error" className="mb-4">
            {fetchError}
          </Alert>
        )}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[1.75rem] leading-[1.75] font-bold text-[#f4f4f5] sm:text-[2.125rem]">
              จัดการการฝากส่ง
            </h1>
            <p className="mt-1 text-sm text-[#a1a1aa]">
              ตรวจสอบรายการฝากส่งทั้งหมดในมุมมองเดียว
            </p>
          </div>
          <MaggaGlassButton
            tone="gold"
            icon={<RefreshCw className="h-4 w-4" />}
            iconPosition="start"
            onClick={fetchSubmissions}
            className="rounded-[10px] px-5"
          >
            รีเฟรช
          </MaggaGlassButton>
        </div>

        <div
          className={cn(
            dashboardSurfaceClass,
            "mb-8 overflow-hidden p-0 shadow-none"
          )}
        >
          <div className="overflow-x-auto border-b border-white/[0.08] px-4 py-3">
            <GlassTabs<SubmissionStatusTab>
              aria-label="กรองตามสถานะการฝากส่ง"
              value={statusFilter}
              onValueChange={handleStatusChange}
              highlightClassName="bg-[#d97706]"
              options={STATUS_TABS}
            />
          </div>

          <div className="bg-black/20 p-4 sm:p-5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#d97706]" />
              <input
                type="text"
                placeholder="ค้นหาตามชื่อเรื่องหรือชื่อผู้ส่ง"
                aria-label="ค้นหาตามชื่อเรื่องหรือชื่อผู้ส่ง"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={cn(maggaInputClass, "py-3 pl-10 font-semibold")}
              />
            </div>
          </div>
        </div>

        <div className={cn(dashboardTableContainerClass, "overflow-x-auto")}>
          <table
            className="admin-work-table min-w-0 md:min-w-[900px] [&_td]:[overflow-wrap:anywhere] [&_td:last-child]:whitespace-normal"
            aria-label="รายการฝากลง"
          >
            <colgroup>
              {submissionsColumns.map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <thead>
              <tr className="bg-white/[0.02]">
                <th className={cn(dashboardTableHeadCellClass, "px-4 py-4")}>
                  ปก
                </th>
                <th className={cn(dashboardTableHeadCellClass, "px-4 py-4")}>
                  ชื่อเรื่อง
                </th>
                <th className={cn(dashboardTableHeadCellClass, "px-4 py-4")}>
                  ผู้ส่ง
                </th>
                <th className={cn(dashboardTableHeadCellClass, "px-4 py-4")}>
                  สถานะ
                </th>
                <th className={cn(dashboardTableHeadCellClass, "px-4 py-4")}>
                  วันที่ส่ง
                </th>
                <th
                  className={cn(
                    dashboardTableHeadCellClass,
                    "px-4 py-4 text-right"
                  )}
                >
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 10 }, (_, index) => (
                  <tr key={index} className={dashboardTableRowClass}>
                    {[
                      "ปก",
                      "ชื่อเรื่อง",
                      "ผู้ส่ง",
                      "สถานะ",
                      "วันที่ส่ง",
                      "จัดการ",
                    ].map((label) => (
                      <td
                        key={label}
                        data-label={label}
                        className="h-[100px] px-4 py-4"
                      >
                        <Skeleton
                          variant="rounded"
                          height={label === "ปก" ? 68 : 24}
                          width={label === "ปก" ? 48 : "80%"}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              ) : submissions.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-16 text-center font-bold tracking-[0.03em] text-[#a1a1aa]"
                  >
                    ไม่พบรายการฝากส่ง
                  </td>
                </tr>
              ) : (
                submissions.map((sub) => (
                  <tr key={sub.id} className={dashboardTableRowClass}>
                    <td data-label="ปก" className="px-4 py-4">
                      <div className="relative h-[68px] w-[48px] shrink-0 overflow-hidden rounded-lg border border-white/[0.04] shadow-[0_4px_12px_rgba(0,0,0,0.3)]">
                        <Image
                          src={sub.coverImage}
                          alt={sub.title}
                          fill
                          sizes="48px"
                          style={{ objectFit: "cover" }}
                        />
                      </div>
                    </td>
                    <td data-label="ชื่อเรื่อง" className="px-4 py-4">
                      <span className="text-[0.95rem] font-medium text-[#f4f4f5]">
                        {sub.title}
                      </span>
                    </td>
                    <td data-label="ผู้ส่ง" className="px-4 py-4">
                      <span className="text-[0.85rem] font-semibold text-[#a1a1aa]">
                        {sub.user.username || sub.user.name || sub.user.email}
                      </span>
                    </td>
                    <td data-label="สถานะ" className="px-4 py-4">
                      <Chip
                        label={getStatusLabel(sub.status)}
                        tone={getStatusTone(sub.status)}
                        size="sm"
                      />
                    </td>
                    <td data-label="ส่งเมื่อ" className="px-4 py-4">
                      <span className="font-mono text-[0.85rem] font-semibold text-[#a1a1aa]">
                        {new Date(sub.submittedAt).toLocaleDateString("th-TH", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </td>
                    <td
                      data-label="จัดการ"
                      className="px-4 py-4 text-right"
                    >
                      <Tooltip title="ดูรายการ">
                        <Link
                          href={`/dashboard/admin/submissions/${sub.id}`}
                          aria-label="ดูรายละเอียด"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#d97706]/15 text-[#d97706] transition duration-200 hover:scale-105 hover:bg-[#d97706]/25"
                        >
                          <Eye className="h-[18px] w-[18px]" />
                        </Link>
                      </Tooltip>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-10 flex justify-center">
          <Pagination
            count={totalPages}
            page={page}
            onChange={(p) => setPage(p)}
          />
        </div>
      </fieldset>
    </div>
  );
}
