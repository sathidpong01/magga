"use client";

import { MaggaGlassButton } from "@/app/components/ui/primitives";

export default function MangaListError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div role="alert" className="min-h-[240px] py-8">
      <h1 className="text-2xl font-bold text-[#f4f4f5]">
        โหลดรายการมังงะไม่สำเร็จ
      </h1>
      <p className="mt-2 text-sm text-[#a1a1aa]">
        ลองโหลดอีกครั้ง โดยคำค้นและตัวกรองยังอยู่ใน URL เดิม
      </p>
      <MaggaGlassButton
        tone="neutral"
        size="md"
        onClick={retry}
        className="mt-4 min-h-[44px] rounded-[10px]"
      >
        ลองใหม่
      </MaggaGlassButton>
    </div>
  );
}
