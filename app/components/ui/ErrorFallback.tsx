"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { MaggaGlassButton } from "@/app/components/ui/primitives";

interface ErrorFallbackProps {
  error?: Error;
  reset?: () => void;
  title?: string;
  description?: string;
}

export default function ErrorFallback({
  error,
  reset,
  title = "เกิดข้อผิดพลาด",
  description = "ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่อีกครั้ง",
}: ErrorFallbackProps) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center px-6 py-20 text-center">
      <div className="mb-6 flex h-[120px] w-[120px] items-center justify-center rounded-full bg-red-500/10">
        <AlertCircle aria-hidden="true" className="h-[60px] w-[60px] text-[#ef4444]" />
      </div>

      <h2 className="mb-2 text-2xl font-semibold text-[#ef4444]">
        {title}
      </h2>

      <p className="mb-2 max-w-[400px] text-base text-magga-text-secondary">
        {description}
      </p>

      {error && process.env.NODE_ENV === "development" && (
        <p className="mb-6 max-w-[500px] break-all font-mono text-xs text-magga-text-muted">
          {error.message}
        </p>
      )}

      {reset && (
        <MaggaGlassButton
          tone="danger"
          size="md"
          onClick={reset}
          icon={<RefreshCw className="h-4 w-4" />}
          iconPosition="start"
          className="mt-4 rounded-[10px]"
        >
          ลองใหม่
        </MaggaGlassButton>
      )}
    </div>
  );
}
