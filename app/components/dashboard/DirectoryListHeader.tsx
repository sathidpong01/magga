"use client";

import { Chip } from "@/app/components/ui/primitives";
import { DashboardSurface } from "./system";
import type { DirectoryKind } from "./directory-list-layout";

export default function DirectoryListHeader({
  kind,
  count,
}: {
  kind: DirectoryKind;
  count?: number;
}) {
  const content = (
    <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
      <div className="max-w-[720px]">
        {kind === "users" && (
          <p className="mb-1 text-xs font-medium tracking-[0.14em] text-[#f59e0b] uppercase">
            DASHBOARD / USERS
          </p>
        )}
        <h1 className="mb-1.5 text-[1.8rem] leading-[1.4] font-bold text-[#f4f4f5] md:text-[2.25rem]">
          {kind === "authors" ? "จัดการผู้แต่ง" : "จัดการผู้ใช้"}
        </h1>
        <p className="leading-[1.75] text-[#a1a1aa]">
          {kind === "authors"
            ? "ดู เพิ่ม แก้ไข และลบข้อมูลผู้แต่ง พร้อมจัดการช่องทางติดต่อ"
            : "ดูสถานะผู้ใช้ จัดการบทบาทและการระงับบัญชี พร้อมสถิติในหน้านี้"}
        </p>
      </div>
      {kind === "users" && (
        <Chip
          label={`ในหน้านี้ ${count ?? "…"}`}
          className="min-w-[86px] justify-center border-white/[0.08] bg-[#17181c] text-[#f4f4f5]"
        />
      )}
    </div>
  );

  return kind === "users" ? (
    <DashboardSurface className="p-[18px] md:p-6">{content}</DashboardSurface>
  ) : (
    <div className="mb-6">{content}</div>
  );
}
