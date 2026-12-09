"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession, isAdminRole } from "@/lib/auth-client";
import { Portal } from "@/app/components/ui/primitives";
import { installReaderProtection } from "@/lib/reader-protection";

export default function DevToolsProtection() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [windowSizeHint, setWindowSizeHint] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const disabled =
    isAdminRole(session) ||
    process.env.NODE_ENV === "development" ||
    process.env.NEXT_PUBLIC_LIGHTHOUSE_TESTING === "true";

  useEffect(() => {
    if (disabled) return;
    return installReaderProtection((active) => {
      setWindowSizeHint(active);
      setDismissed(false);
    });
  }, [disabled, pathname]);

  if (disabled || !windowSizeHint || dismissed) return null;

  return (
    <Portal>
      <div className="magga-reader-notice fixed right-4 bottom-6 left-4 z-[1400] max-w-[360px] sm:left-auto">
        <div
          role="status"
          className="rounded-lg border border-magga-gold-border bg-[#26262c] p-4 text-[#f4f4f5] shadow-[0_25px_60px_rgba(0,0,0,0.5)]"
        >
          <p className="mb-1 font-semibold">โปรดเคารพผลงานผู้แปล</p>
          <p className="text-sm text-[#a1a1aa]">
            อ่านบน MAGGA และหลีกเลี่ยงการคัดลอกภาพไปเผยแพร่ต่อโดยไม่ได้รับอนุญาต
          </p>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="mt-2 inline-flex min-h-[44px] cursor-pointer items-center bg-transparent px-2 text-sm font-semibold text-[#f59e0b] transition hover:text-[#fbbf24]"
          >
            ปิดข้อความ
          </button>
        </div>
      </div>
    </Portal>
  );
}
