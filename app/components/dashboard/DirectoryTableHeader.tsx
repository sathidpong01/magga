import type { ReactNode } from "react";
import type { DirectoryKind } from "./directory-list-layout";

export default function DirectoryTableHeader({
  kind,
  count,
  children,
}: {
  kind: DirectoryKind;
  count?: number;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.02] px-4 py-4 md:px-6">
      <h2 className="text-[0.85rem] font-semibold text-[#f4f4f5]">
        {kind === "authors" ? "รายชื่อผู้แต่ง" : "รายชื่อผู้ใช้"} ({count ?? "…"})
      </h2>
      {children}
    </div>
  );
}
