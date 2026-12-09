"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { authFetch } from "@/lib/auth-fetch";
import { commentsColumns } from "@/app/components/dashboard/moderation-list-layout";
import {
  dashboardDangerButtonClass,
  dashboardGhostButtonClass,
  dashboardSecondaryButtonClass,
  dashboardSelectClass,
  dashboardSurfaceClass,
  dashboardTableRowClass,
  dashboardTextFieldClass,
} from "@/app/components/dashboard/system";
import {
  Alert,
  Avatar,
  Chip,
  MaggaGlassButton,
  Skeleton,
} from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

export interface AdminComment {
  id: string;
  content: string;
  imageUrl: string | null;
  voteScore: number;
  createdAt: string;
  status?: string;
  authorName?: string | null;
  guestPublicCode?: string | null;
  guestId?: string | null;
  guestIsBanned?: boolean;
  user: {
    id: string;
    name: string | null;
    username: string | null;
    image: string | null;
  };
  manga: { id: string; title: string; slug: string | null };
  parent: {
    id: string;
    content: string;
    user: { name: string | null; username: string | null };
  } | null;
}

export interface AdminCommentsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface Report {
  id: string;
  commentId: string;
  reason: string;
  status: string;
  createdAt: string;
  commentContent: string;
  mangaTitle: string;
}

const statusNames: Record<string, string> = {
  published: "เผยแพร่",
  pending: "ยังไม่เผยแพร่ (ข้อมูลเดิม)",
  hidden: "ซ่อนอยู่ (ข้อมูลเดิม)",
  deleted: "ลบแล้ว",
};

export default function CommentsManager({
  initialComments,
  initialPagination,
  loading = false,
}: {
  initialComments: AdminComment[];
  initialPagination: AdminCommentsPagination;
  loading?: boolean;
}) {
  const activeRequest = useRef<AbortController | null>(null);
  const mutationLock = useRef(false);
  const loadedKey = useRef(
    JSON.stringify([initialPagination.page, initialPagination.limit, "", ""]),
  );
  const [comments, setComments] = useState(initialComments);
  const [pagination, setPagination] = useState(initialPagination);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reports, setReports] = useState<Report[]>([]);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [deleteIds, setDeleteIds] = useState<string[]>([]);

  const request = useCallback(async (url: string, init?: RequestInit) => {
    const response = await authFetch(url, init);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "ทำรายการไม่ได้");
    return data;
  }, []);

  const load = useCallback(async () => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(pagination.page),
        limit: String(pagination.limit),
        search: query,
        status,
      });
      const data = await request(`/api/admin/comments?${params}`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted || activeRequest.current !== controller)
        return;
      loadedKey.current = JSON.stringify([
        pagination.page,
        pagination.limit,
        query,
        status,
      ]);
      setComments(data.comments);
      setPagination(data.pagination);
      setSelected([]);
      setDeleteIds([]);
    } catch (cause) {
      if (!controller.signal.aborted && activeRequest.current === controller)
        setError(cause instanceof Error ? cause.message : "โหลดไม่ได้");
    } finally {
      if (!controller.signal.aborted && activeRequest.current === controller)
        setBusy(false);
    }
  }, [pagination.page, pagination.limit, query, status, request]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearch(params.get("search") ?? "");
    setQuery(params.get("search") ?? "");
    setStatus(params.get("status") ?? "");
    const page = Number(params.get("page")),
      limit = Number(params.get("limit"));
    if (Number.isSafeInteger(page) && page > 0)
      setPagination((p) => ({ ...p, page, limit: limit === 50 ? 50 : 20 }));
    return () => activeRequest.current?.abort();
  }, []);

  useEffect(() => {
    const key = JSON.stringify([
      pagination.page,
      pagination.limit,
      query,
      status,
    ]);
    if (loading || key === loadedKey.current) return;
    const params = new URLSearchParams(location.search);
    params.set("page", String(pagination.page));
    params.set("limit", String(pagination.limit));
    if (query) params.set("search", query);
    else params.delete("search");
    if (status) params.set("status", status);
    else params.delete("status");
    history.replaceState(history.state, "", location.pathname + "?" + params);
    setSelected([]);
    void load();
  }, [load, loading, pagination.page, pagination.limit, query, status]);

  const moderate = async (action: string, ids = selected) => {
    if (!ids.length || mutationLock.current) return;
    mutationLock.current = true;
    activeRequest.current?.abort();
    setBusy(true);
    setError("");
    try {
      await request("/api/admin/comments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commentIds: ids,
          action,
          reason: reason.trim() || undefined,
        }),
      });
      setNotice(
        action === "delete"
          ? "ลบความคิดเห็นและรูปแนบถาวรแล้ว"
          : "บันทึกการจัดการแล้ว",
      );
      setDeleteIds([]);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "จัดการไม่ได้");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  };

  const loadReports = useCallback(async () => {
    setReportsOpen(true);
    setBusy(true);
    setError("");
    try {
      const data = await request("/api/admin/comment-reports?status=open");
      setReports(data.reports);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "โหลดรายงานไม่ได้");
    } finally {
      setBusy(false);
    }
  }, [request]);

  useEffect(() => {
    if (
      !loading &&
      new URLSearchParams(location.search).get("reports") === "open"
    )
      void loadReports();
  }, [loadReports, loading]);

  const resolveReport = async (id: string, reportStatus: string) => {
    if (mutationLock.current) return;
    mutationLock.current = true;
    setBusy(true);
    setError("");
    try {
      await request("/api/admin/comment-reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportIds: [id], status: reportStatus }),
      });
      await loadReports();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "บันทึกรายงานไม่ได้");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  };

  const pageIndex = Math.max(0, pagination.page - 1);
  const rangeStart =
    pagination.total === 0 ? 0 : pageIndex * pagination.limit + 1;
  const rangeEnd = Math.min(
    pagination.total,
    (pageIndex + 1) * pagination.limit,
  );
  const maxPage = Math.max(
    1,
    Math.ceil(pagination.total / Math.max(1, pagination.limit)),
  );

  return (
    <div
      data-admin-list-ready={loading ? undefined : true}
      aria-busy={loading || busy}
    >
      <fieldset disabled={loading} className="m-0 min-w-0 border-0 p-0">
        <h1 className="mb-2 text-2xl font-bold text-[#f4f4f5] sm:text-3xl">
          จัดการความคิดเห็น
        </h1>
        <p className="mb-6 text-sm text-[#a1a1aa]">
          ความคิดเห็นใหม่เผยแพร่ทันที การลบจะลบข้อความและรูปแนบถาวร
          โดยรักษาการตอบกลับไว้
        </p>

        <div className={cn(dashboardSurfaceClass, "mb-4 rounded-[10px] p-4")}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setQuery(search);
              setPagination((previous) => ({ ...previous, page: 1 }));
            }}
            className="mb-4 flex flex-wrap items-end gap-2"
          >
            <div className="min-w-[180px] flex-1">
              <label
                htmlFor="admin-comments-search"
                className="mb-1 block text-xs font-medium text-[#a1a1aa]"
              >
                ค้นหาเนื้อหา ผู้ใช้ หรือมังงะ
              </label>
              <input
                id="admin-comments-search"
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ค้นหาเนื้อหา ผู้ใช้ หรือมังงะ"
                className={cn(dashboardTextFieldClass, "min-h-[42px] py-2")}
              />
            </div>

            <MaggaGlassButton
              type="submit"
              tone="gold"
              size="md"
              disabled={busy}
              className="min-h-[42px] rounded-[10px]"
            >
              ค้นหา
            </MaggaGlassButton>

            <div className="min-w-[150px]">
              <label
                htmlFor="admin-comments-status"
                className="mb-1 block text-xs font-medium text-[#a1a1aa]"
              >
                สถานะ
              </label>
              <select
                id="admin-comments-status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPagination((previous) => ({ ...previous, page: 1 }));
                }}
                className={cn(dashboardSelectClass, "min-h-[42px] py-2")}
              >
                <option value="">ทั้งหมด</option>
                {Object.entries(statusNames).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void load()}
              className={cn(dashboardSecondaryButtonClass, "min-h-[42px]")}
            >
              รีเฟรช
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void loadReports()}
              className={cn(dashboardSecondaryButtonClass, "min-h-[42px]")}
            >
              ตรวจรายงาน
            </button>
          </form>

          <div>
            <label
              htmlFor="admin-comments-reason"
              className="mb-1 block text-xs font-medium text-[#a1a1aa]"
            >
              เหตุผลการจัดการ (บันทึกในประวัติ)
            </label>
            <input
              id="admin-comments-reason"
              type="text"
              value={reason}
              maxLength={500}
              onChange={(event) => setReason(event.target.value)}
              placeholder="เหตุผลการจัดการ (บันทึกในประวัติ)"
              className={cn(dashboardTextFieldClass, "min-h-[42px] py-2")}
            />
          </div>

          <div className="flex min-h-[52px] flex-wrap items-center gap-3 pt-2">
            <span className="text-sm text-[#a1a1aa]">
              เลือก {selected.length} รายการ
            </span>
            <button
              type="button"
              disabled={busy || !selected.length}
              onClick={() => setDeleteIds(selected)}
              className={cn(
                dashboardDangerButtonClass,
                "min-h-[38px] px-3.5 py-1.5 text-xs",
              )}
            >
              ลบที่เลือก
            </button>
          </div>

          {deleteIds.length > 0 && (
            <Alert severity="warning" className="mt-2">
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  ลบ {deleteIds.length} ความคิดเห็นนี้ถาวรหรือไม่?
                  ข้อความและรูปแนบจะถูกลบทันทีและกู้คืนไม่ได้ การตอบกลับจะยังอยู่
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void moderate("delete", deleteIds)}
                    className={cn(
                      dashboardDangerButtonClass,
                      "min-h-[36px] px-3 py-1 text-xs",
                    )}
                  >
                    ยืนยันลบถาวร
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDeleteIds([])}
                    className={cn(
                      dashboardGhostButtonClass,
                      "min-h-[36px] px-3 py-1 text-xs text-[#f4f4f5]",
                    )}
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            </Alert>
          )}
        </div>

        <div aria-live="polite" className="mb-3 min-h-[28px] space-y-1.5">
          {error && <Alert severity="error">{error}</Alert>}
          {notice && <p className="text-sm text-[#10b981]">{notice}</p>}
          {busy && <p className="text-sm text-[#a1a1aa]">กำลังดำเนินการ...</p>}
        </div>

        <div className={cn(dashboardSurfaceClass, "overflow-x-auto")}>
          <table
            className="admin-work-table min-[900px]:min-w-[900px] [&_td]:break-words [&_td:last-child]:whitespace-normal"
            aria-label="รายการความคิดเห็น"
          >
            <colgroup>
              {commentsColumns.map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b border-white/[0.08] bg-black/20">
                <th className="px-2 py-3 text-left">
                  <input
                    type="checkbox"
                    aria-label="เลือกทุกความคิดเห็นในหน้านี้"
                    checked={
                      comments.length > 0 && selected.length === comments.length
                    }
                    ref={(el) => {
                      if (el) {
                        el.indeterminate =
                          selected.length > 0 &&
                          selected.length < comments.length;
                      }
                    }}
                    onChange={(event) =>
                      setSelected(
                        event.target.checked
                          ? comments.map((comment) => comment.id)
                          : [],
                      )
                    }
                    className="h-4 w-4 cursor-pointer accent-[#d97706]"
                  />
                </th>
                {["ผู้เขียน", "ความคิดเห็น", "มังงะ", "สถานะ", "จัดการ"].map(
                  (label) => (
                    <th
                      key={label}
                      className="px-2 py-3 text-left text-xs font-semibold text-[#a1a1aa]"
                    >
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: pagination.limit }, (_, index) => (
                  <tr key={index} className={dashboardTableRowClass}>
                    {[
                      "เลือก",
                      "ผู้เขียน",
                      "ความคิดเห็น",
                      "มังงะ",
                      "สถานะ",
                      "จัดการ",
                    ].map((label) => (
                      <td key={label} data-label={label} className="h-[88px]">
                        <Skeleton
                          variant="rounded"
                          width="80%"
                          height={label === "เลือก" ? 24 : 32}
                        />
                      </td>
                    ))}
                  </tr>
                ))}

              {!loading && !comments.length && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-sm text-[#a1a1aa]"
                  >
                    ไม่พบความคิดเห็นในตัวกรองนี้
                  </td>
                </tr>
              )}

              {comments.map((comment) => (
                <tr key={comment.id} className={dashboardTableRowClass}>
                  <td data-label="เลือก">
                    <input
                      type="checkbox"
                      aria-label={`เลือกความคิดเห็นของ ${comment.authorName || comment.user.name || "ผู้ใช้"}`}
                      checked={selected.includes(comment.id)}
                      onChange={(event) =>
                        setSelected((previous) =>
                          event.target.checked
                            ? [...previous, comment.id]
                            : previous.filter((id) => id !== comment.id),
                        )
                      }
                      className="h-4 w-4 cursor-pointer accent-[#d97706]"
                    />
                  </td>

                  <td data-label="ผู้เขียน">
                    <div className="flex items-center gap-2">
                      <Avatar
                        src={comment.user.image || undefined}
                        alt=""
                        size={32}
                      />
                      <span className="text-sm text-[#f4f4f5]">
                        {comment.authorName ||
                          comment.user.name ||
                          comment.user.username ||
                          "ผู้เยี่ยมชม"}
                      </span>
                    </div>
                    {comment.guestId && (
                      <span className="mt-0.5 block text-xs text-[#a1a1aa]">
                        Guest #{comment.guestPublicCode}
                        {comment.guestIsBanned && " · ถูกระงับ"}
                      </span>
                    )}
                  </td>

                  <td
                    data-label="ความคิดเห็น"
                    className="min-w-[180px] text-sm break-words whitespace-pre-wrap text-[#f4f4f5]"
                  >
                    {comment.parent && (
                      <span className="mb-1 block text-xs text-[#a1a1aa]">
                        ตอบกลับ: {comment.parent.content.slice(0, 80)}
                      </span>
                    )}
                    {comment.content}
                    {comment.imageUrl && (
                      <a
                        href={comment.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="เปิดรูปแนบ"
                        className="mt-2 block w-fit"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={comment.imageUrl}
                          loading="lazy"
                          alt="รูปแนบ"
                          className="block h-[100px] w-[100px] rounded-md object-contain"
                        />
                      </a>
                    )}
                  </td>

                  <td data-label="มังงะ">
                    <Link
                      href={`/${comment.manga.slug || comment.manga.id}`}
                      className="text-sm font-medium text-[#f59e0b] hover:underline"
                    >
                      {comment.manga.title}
                    </Link>
                  </td>

                  <td data-label="สถานะ">
                    <Chip
                      size="sm"
                      tone={
                        comment.status === "deleted"
                          ? "danger"
                          : comment.status === "published" || !comment.status
                            ? "emerald"
                            : "default"
                      }
                      label={statusNames[comment.status || "published"]}
                      className="h-auto max-w-full whitespace-normal"
                    />
                    <span className="mt-1 block text-xs text-[#a1a1aa]">
                      {new Date(comment.createdAt).toLocaleString("th-TH")}
                    </span>
                  </td>

                  <td data-label="จัดการ">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {comment.status !== "deleted" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setDeleteIds([comment.id])}
                          className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-[#ef4444]/30 bg-[#ef4444]/10 px-2.5 text-xs font-semibold text-[#f87171] transition hover:bg-[#ef4444]/20 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          ลบถาวร
                        </button>
                      )}
                      {comment.guestId && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void moderate(
                              comment.guestIsBanned
                                ? "unban-guest"
                                : "ban-guest",
                              [comment.id],
                            )
                          }
                          className={cn(
                            "inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border px-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45",
                            comment.guestIsBanned
                              ? "border-white/15 bg-white/[0.04] text-[#f4f4f5] hover:bg-white/[0.08]"
                              : "border-[#ef4444]/30 bg-[#ef4444]/10 text-[#f87171] hover:bg-[#ef4444]/20",
                          )}
                        >
                          {comment.guestIsBanned
                            ? "ปลดระงับ guest"
                            : "ระงับ guest"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination bar */}
        <div className="mt-3 flex flex-wrap items-center justify-end gap-4 px-2 py-2 text-sm text-[#a1a1aa]">
          <div className="flex items-center gap-2">
            <label htmlFor="comments-rows-per-page" className="text-xs">
              ต่อหน้า
            </label>
            <select
              id="comments-rows-per-page"
              value={pagination.limit}
              disabled={busy}
              onChange={(event) =>
                setPagination((previous) => ({
                  ...previous,
                  page: 1,
                  limit: Number(event.target.value),
                }))
              }
              className="rounded-lg border border-white/[0.1] bg-[#17181c] px-2 py-1 text-xs text-[#f4f4f5] outline-none focus:border-[#d97706]"
            >
              {[20, 50, 100].map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs tabular-nums">
            {rangeStart}–{rangeEnd} จาก {pagination.total}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="หน้าก่อนหน้า"
              disabled={busy || pagination.page <= 1}
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: Math.max(1, previous.page - 1),
                }))
              }
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#f4f4f5] transition hover:border-[#d97706]/50 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="หน้าถัดไป"
              disabled={busy || pagination.page >= maxPage}
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page + 1,
                }))
              }
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#f4f4f5] transition hover:border-[#d97706]/50 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {reportsOpen && (
          <div id="admin-reports" className="mt-6">
            <h2 className="mb-3 text-lg font-bold text-[#f4f4f5]">
              รายงานที่รอตรวจ
            </h2>
            {!reports.length && (
              <p className="py-6 text-sm text-[#a1a1aa]">
                ไม่มีรายงานที่รอตรวจ
              </p>
            )}
            <div className="divide-y divide-white/[0.08]">
              {reports.map((report) => (
                <div key={report.id} className="space-y-2 py-4">
                  <p className="text-sm font-semibold text-[#f4f4f5]">
                    {report.mangaTitle} · {report.reason}
                  </p>
                  <p className="text-sm break-words whitespace-pre-wrap text-[#a1a1aa]">
                    {report.commentContent}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setDeleteIds([report.commentId]);
                        window.scrollTo({ top: 0, behavior: "auto" });
                      }}
                      className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-[#ef4444]/30 bg-[#ef4444]/10 px-3 text-xs font-semibold text-[#f87171] transition hover:bg-[#ef4444]/20 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      ลบความคิดเห็นถาวร
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void resolveReport(report.id, "resolved")}
                      className={cn(
                        dashboardSecondaryButtonClass,
                        "min-h-[36px] px-3 py-1 text-xs",
                      )}
                    >
                      ดำเนินการแล้ว
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void resolveReport(report.id, "dismissed")}
                      className={cn(
                        dashboardGhostButtonClass,
                        "min-h-[36px] px-3 py-1 text-xs",
                      )}
                    >
                      ปิดรายงาน
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </fieldset>
    </div>
  );
}
