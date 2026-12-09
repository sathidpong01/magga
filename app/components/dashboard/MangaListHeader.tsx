"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { dashboardPrimaryButtonClass } from "./system";

export default function MangaListHeader() {
  return (
    <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold text-[#f4f4f5]">จัดการมังงะ</h1>
      <Link
        href="/dashboard/admin/manga/create"
        prefetch={false}
        className={cn(dashboardPrimaryButtonClass, "no-underline")}
      >
        + เพิ่มมังงะ
      </Link>
    </div>
  );
}
