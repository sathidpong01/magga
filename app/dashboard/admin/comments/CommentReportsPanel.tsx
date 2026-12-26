"use client";

import {
  dashboardGhostButtonClass,
  dashboardSecondaryButtonClass,
} from "@/app/components/dashboard/system";
import { cn } from "@/lib/cn";

export interface AdminCommentReport {
  id: string;
  commentId: string;
  reason: string;
  status: string;
  createdAt: string;
  commentContent: string;
  mangaTitle: string;
}

export default function CommentReportsPanel({
  reports,
  busy,
  onRequestDelete,
  onResolve,
}: {
  reports: AdminCommentReport[];
  busy: boolean;
  onRequestDelete: (commentId: string) => void;
  onResolve: (reportId: string, status: "resolved" | "dismissed") => void;
}) {
  return (
    <div id="admin-reports" className="mt-6">
      <h2 className="mb-3 text-lg font-bold text-[#f4f4f5]">
        รายงานที่รอตรวจ
      </h2>
      {!reports.length && (
        <p className="py-6 text-sm text-[#a1a1aa]">ไม่มีรายงานที่รอตรวจ</p>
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
                onClick={() => onRequestDelete(report.commentId)}
                className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-[#ef4444]/30 bg-[#ef4444]/10 px-3 text-xs font-semibold text-[#f87171] transition hover:bg-[#ef4444]/20 disabled:cursor-not-allowed disabled:opacity-45"
              >
                ลบความคิดเห็นถาวร
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onResolve(report.id, "resolved")}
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
                onClick={() => onResolve(report.id, "dismissed")}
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
  );
}
