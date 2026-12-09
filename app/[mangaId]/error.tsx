"use client";

import ErrorFallback from "@/app/components/ui/ErrorFallback";

export default function MangaError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6">
      <ErrorFallback
        error={error}
        reset={reset}
        title="ไม่สามารถโหลดมังงะได้"
        description="ขออภัย เกิดข้อผิดพลาดในการโหลดมังงะ กรุณาลองใหม่หรือกลับไปหน้าแรก"
      />
    </div>
  );
}
