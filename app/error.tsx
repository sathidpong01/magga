"use client";

import ErrorFallback from "@/app/components/ui/ErrorFallback";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-16 md:px-6">
      <ErrorFallback
        error={error}
        reset={reset}
        title="เกิดข้อผิดพลาด"
        description="ขออภัย เกิดข้อผิดพลาดในการโหลดหน้านี้ กรุณาลองใหม่อีกครั้ง"
      />
    </div>
  );
}
