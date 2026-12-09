"use client";

import ErrorFallback from "@/app/components/ui/ErrorFallback";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex justify-center px-4 py-12">
      <ErrorFallback
        error={error}
        reset={reset}
        title="เกิดข้อผิดพลาดในแดชบอร์ด"
        description="ขออภัย เกิดข้อผิดพลาดในการโหลดข้อมูลแดชบอร์ด กรุณาลองใหม่อีกครั้ง"
      />
    </div>
  );
}
