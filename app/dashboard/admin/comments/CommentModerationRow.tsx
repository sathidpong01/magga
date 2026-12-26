"use client";

import Link from "next/link";
import { dashboardTableRowClass } from "@/app/components/dashboard/system";
import { Avatar, Chip } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";
import type { AdminComment } from "./CommentsManager";

const statusNames: Record<string, string> = {
  published: "เผยแพร่",
  pending: "ยังไม่เผยแพร่ (ข้อมูลเดิม)",
  hidden: "ซ่อนอยู่ (ข้อมูลเดิม)",
  deleted: "ลบแล้ว",
};

export default function CommentModerationRow({
  comment,
  selected,
  busy,
  onToggleSelect,
  onRequestDelete,
  onToggleGuestBan,
}: {
  comment: AdminComment;
  selected: boolean;
  busy: boolean;
  onToggleSelect: (commentId: string, checked: boolean) => void;
  onRequestDelete: (commentId: string) => void;
  onToggleGuestBan: (comment: AdminComment) => void;
}) {
  const commenterName =
    comment.authorName ||
    comment.user.name ||
    comment.user.username ||
    "ผู้เยี่ยมชม";

  return (
    <tr className={dashboardTableRowClass}>
      <td data-label="เลือก" className="!p-1">
        <label className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg hover:bg-white/[0.04]">
          <input
            type="checkbox"
            aria-label={`เลือกความคิดเห็นของ ${commenterName}`}
            checked={selected}
            onChange={(event) => onToggleSelect(comment.id, event.target.checked)}
            className="h-4 w-4 cursor-pointer accent-[#d97706]"
          />
        </label>
      </td>

      <td data-label="ผู้เขียน">
        <div className="flex items-center gap-2">
          <Avatar
            src={comment.user.image || undefined}
            alt={commenterName}
            size={32}
          />
          <span className="text-sm text-[#f4f4f5]">{commenterName}</span>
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
              onClick={() => onRequestDelete(comment.id)}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-[#ef4444]/30 bg-[#ef4444]/10 px-2.5 text-xs font-semibold text-[#f87171] transition hover:bg-[#ef4444]/20 disabled:cursor-not-allowed disabled:opacity-45"
            >
              ลบถาวร
            </button>
          )}
          {comment.guestId && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onToggleGuestBan(comment)}
              className={cn(
                "inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border px-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45",
                comment.guestIsBanned
                  ? "border-white/15 bg-white/[0.04] text-[#f4f4f5] hover:bg-white/[0.08]"
                  : "border-[#ef4444]/30 bg-[#ef4444]/10 text-[#f87171] hover:bg-[#ef4444]/20",
              )}
            >
              {comment.guestIsBanned ? "ปลดระงับ guest" : "ระงับ guest"}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
