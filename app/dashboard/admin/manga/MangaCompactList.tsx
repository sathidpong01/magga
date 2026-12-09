"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import AdminRowMenu from "@/app/components/dashboard/AdminRowMenu";
import { Chip } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";
import type { ViewSummary } from "@/lib/view-history";

export type ManagedManga = {
  id: string;
  title: string;
  slug: string | null;
  coverImage: string;
  isHidden: boolean;
  scheduledPublishAt?: string | null;
  publicationTimeZone?: string | null;
  viewCount: number;
  viewHistory?: ViewSummary | null;
  category: { id?: string; name: string } | null;
  tags: { id: string; name: string }[];
  author: { id?: string; name: string } | null;
};

export function MangaStatus({ manga }: { manga: ManagedManga }) {
  const scheduled = manga.isHidden && manga.scheduledPublishAt;
  return (
    <div className="flex min-w-0 flex-col items-start">
      <Chip
        size="sm"
        tone={scheduled ? "gold" : manga.isHidden ? "default" : "emerald"}
        label={scheduled ? "ตั้งเวลาแล้ว" : manga.isHidden ? "ซ่อน" : "เผยแพร่"}
        className="min-h-[24px] py-0.5 text-xs"
      />
      {scheduled && (
        <span className="mt-1 text-xs break-words text-[#a1a1aa]">
          {new Intl.DateTimeFormat("th-TH", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: manga.publicationTimeZone || "Asia/Bangkok",
          }).format(new Date(scheduled))}
          {` (${manga.publicationTimeZone === "Asia/Bangkok" || !manga.publicationTimeZone ? "เวลาไทย" : manga.publicationTimeZone})`}
        </span>
      )}
    </div>
  );
}

export default function MangaCompactList({
  mangas,
  selecting,
  selected,
  busy,
  onSelect,
  onSettings,
  onDelete,
  onVisibility,
  onHistory,
}: {
  mangas: ManagedManga[];
  selecting: boolean;
  selected: string[];
  busy: boolean;
  onSelect: (id: string) => void;
  onSettings: (manga: ManagedManga) => void;
  onDelete: (manga: ManagedManga) => void;
  onVisibility: (manga: ManagedManga) => void;
  onHistory: (manga: ManagedManga) => void;
}) {
  const [expanded, setExpanded] = useState<string[]>([]);

  function toggle(id: string) {
    setExpanded((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id],
    );
  }

  return (
    <ul aria-label="รายการมังงะ" className="m-0 list-none p-0">
      {mangas.map((manga) => {
        const open = expanded.includes(manga.id);
        const weekViews = manga.viewHistory?.points.reduce(
          (sum, point) => sum + (point.views ?? 0),
          0,
        );
        const isSelected = selected.includes(manga.id);

        return (
          <li
            key={manga.id}
            data-manga-item={manga.id}
            className={cn(
              "min-h-[180px] border-b border-white/[0.08] px-3 py-2 last:border-b-0 sm:px-4",
              isSelected ? "bg-[#d97706]/15" : "bg-transparent",
            )}
          >
            <div className="flex items-start gap-3">
              {selecting && (
                <label className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={isSelected}
                    onChange={() => onSelect(manga.id)}
                    aria-label={`เลือก ${manga.title}`}
                    className="h-4 w-4 cursor-pointer accent-[#d97706] disabled:cursor-not-allowed"
                  />
                </label>
              )}

              <Link
                href={`/${manga.slug || manga.id}`}
                prefetch={false}
                aria-label={`เปิดหน้าเรื่อง ${manga.title}`}
                className="shrink-0"
              >
                <span className="inline-flex h-[80px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#26262c]">
                  {manga.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={manga.coverImage}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </span>
              </Link>

              <div className="min-w-0 flex-1">
                <p className="min-h-[1.75rem] truncate text-base leading-[1.75] font-semibold text-[#f4f4f5]">
                  {manga.title}
                </p>
                <p className="min-h-[1.53rem] truncate text-sm leading-[1.75] text-[#a1a1aa]">
                  {manga.author?.name || "ไม่ระบุผู้แต่ง"}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <MangaStatus manga={manga} />
                  {manga.category && (
                    <span className="max-w-full truncate text-xs text-[#a1a1aa]">
                      {manga.category.name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-1 flex min-h-[44px] flex-wrap items-center gap-1.5">
              {manga.tags.slice(0, 2).map((tag) => (
                <Chip
                  key={tag.id}
                  label={tag.name}
                  size="sm"
                  className="min-h-[24px] max-w-[100px] truncate bg-[#26262c] py-0.5 text-xs text-[#a1a1aa]"
                />
              ))}
              <button
                type="button"
                onClick={() => toggle(manga.id)}
                aria-expanded={open}
                aria-controls={`manga-details-${manga.id}`}
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-medium text-[#a1a1aa] transition hover:bg-white/[0.06] hover:text-[#f4f4f5]"
              >
                {open
                  ? "ย่อรายละเอียด"
                  : manga.tags.length > 2
                    ? `+${manga.tags.length - 2} · รายละเอียด`
                    : "รายละเอียด"}
              </button>
            </div>

            {open && (
              <div
                id={`manga-details-${manga.id}`}
                className="space-y-0.5 py-2 break-words"
              >
                <p className="text-sm font-semibold text-[#f4f4f5]">
                  {manga.title}
                </p>
                <p className="text-sm text-[#a1a1aa]">
                  ผู้แต่ง: {manga.author?.name || "ไม่ระบุ"}
                </p>
                <p className="text-sm text-[#a1a1aa]">
                  หมวดหมู่: {manga.category?.name || "ไม่ระบุ"}
                </p>
                <p className="text-sm text-[#a1a1aa]">
                  แท็ก:{" "}
                  {manga.tags.map((tag) => tag.name).join(", ") || "ไม่มีแท็ก"}
                </p>
              </div>
            )}

            <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#a1a1aa] tabular-nums">
                <span className="block">
                  ยอดอ่าน {manga.viewCount.toLocaleString()}
                </span>
                <span>
                  {weekViews === undefined
                    ? "ยังไม่มีข้อมูล 7 วัน"
                    : `7 วัน ${weekViews.toLocaleString()}`}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <Link
                  href={`/dashboard/admin/manga/${manga.id}/edit`}
                  prefetch={false}
                  aria-disabled={busy || undefined}
                  tabIndex={busy ? -1 : undefined}
                  aria-label={`แก้ไข ${manga.title}`}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-[#f59e0b] no-underline transition hover:bg-[#d97706]/12",
                    busy && "pointer-events-none opacity-45",
                  )}
                >
                  <Pencil className="h-4 w-4" />
                  แก้ไข
                </Link>
                <AdminRowMenu
                  title={manga.title}
                  disabled={busy}
                  actions={[
                    {
                      label: "เปิดหน้าเรื่อง",
                      icon: <ExternalLink className="h-4 w-4" />,
                      href: `/${manga.slug || manga.id}`,
                      newTab: true,
                    },
                    {
                      label: "ตั้งค่าด่วน",
                      icon: <SlidersHorizontal className="h-4 w-4" />,
                      onClick: () => onSettings(manga),
                    },
                    {
                      label: "ดูสถิติ",
                      icon: <BarChart3 className="h-4 w-4" />,
                      onClick: () => onHistory(manga),
                    },
                    {
                      label: manga.isHidden ? "เผยแพร่เรื่อง" : "ซ่อนเรื่อง",
                      icon: manga.isHidden ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <EyeOff className="h-4 w-4" />
                      ),
                      onClick: () => onVisibility(manga),
                    },
                    {
                      label: "ลบเรื่อง",
                      icon: <Trash2 className="h-4 w-4" />,
                      danger: true,
                      onClick: () => onDelete(manga),
                    },
                  ]}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
