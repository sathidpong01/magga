"use client";

import { useRef, useState } from "react";
import { Alert } from "@/app/components/ui/primitives";
import { authFetch } from "@/lib/auth-fetch";

export default function CacheRefreshNotice({
  onRefreshed,
}: {
  onRefreshed: () => void;
}) {
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const refresh = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setFailed(false);
    try {
      const response = await authFetch("/api/admin/manga/cache-refresh", {
        method: "POST",
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      });
      const result = await response.json();
      if (
        !response.ok ||
        result.cache_refresh_pending !== false ||
        result.success !== true
      ) {
        throw new Error("Cache refresh pending");
      }
      onRefreshed();
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <Alert
      severity="warning"
      className="mb-4 items-center"
      action={
        <button
          type="button"
          disabled={busy}
          onClick={refresh}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-amber-200 transition hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "กำลังอัปเดต..." : "อัปเดตแคชอีกครั้ง"}
        </button>
      }
    >
      บันทึกข้อมูลแล้ว แต่หน้าเว็บสาธารณะยังอาจแสดงข้อมูลเดิม
      กดอัปเดตแคชโดยไม่ต้องบันทึกข้อมูลซ้ำ
      {failed && " — ยังอัปเดตไม่ได้ กรุณาลองใหม่อีกครั้ง"}
    </Alert>
  );
}
