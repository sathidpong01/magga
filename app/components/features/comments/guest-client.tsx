import { useCallback, useEffect, useRef, useState } from "react";
import { MaggaGlassButton, maggaGhostBtnClass } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

type TurnstileAPI = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileAPI;
  }
}
let scriptPromise: Promise<void> | undefined;
function loadScript() {
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise)
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = undefined;
        script.remove();
        reject(new Error("โหลดการยืนยันไม่ได้ กรุณาลองใหม่"));
      };
      document.head.appendChild(script);
    });
  return scriptPromise;
}
export type CommentActor = {
  kind: "guest" | "member";
  name: string;
  image?: string | null;
  publicCode?: string;
  canVote: boolean;
  requiresVerification?: boolean;
};
export { commentRequest } from "./request";
export function GuestVerification({
  siteKey,
  onToken,
  requested = 0,
}: {
  siteKey: string | null;
  onToken: (token: string | null) => void;
  requested?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => {
    if (requested > 0) {
      setError("");
      setActive(true);
      setAttempt((value) => value + 1);
    }
  }, [requested]);
  const tokenCallback = useRef(onToken);
  useEffect(() => {
    tokenCallback.current = onToken;
  }, [onToken]);
  useEffect(() => {
    if (!active || !siteKey) return;
    let cancelled = false;
    let widget: string | undefined;
    loadScript()
      .then(() => {
        if (cancelled || !host.current || !window.turnstile) return;
        widget = window.turnstile.render(host.current, {
          sitekey: siteKey,
          action: "comment",
          theme: "dark",
          size: "compact",
          callback: (token: string) => tokenCallback.current(token),
          "expired-callback": () => tokenCallback.current(null),
          "error-callback": () => {
            tokenCallback.current(null);
            setError("ยืนยันไม่สำเร็จ กรุณาลองใหม่");
          },
        });
      })
      .catch((cause: Error) => setError(cause.message));
    return () => {
      cancelled = true;
      if (widget) window.turnstile?.remove(widget);
    };
  }, [active, siteKey, attempt]);
  const start = useCallback(() => {
    setError("");
    setActive(true);
    setAttempt((value) => value + 1);
  }, []);
  return (
    <div className="mt-2 min-h-[44px]">
      {!active && (
        <MaggaGlassButton
          tone="neutral"
          material="tinted"
          size="md"
          onClick={start}
          className="min-h-[44px] rounded-[10px]"
        >
          ยืนยันว่าไม่ใช่บอต
        </MaggaGlassButton>
      )}
      {active && !siteKey && (
        <p className="text-sm text-red-400" role="alert">
          ระบบยืนยันยังไม่พร้อม ข้อความและรูปของคุณยังอยู่ กรุณาลองใหม่ภายหลัง
        </p>
      )}
      <div ref={host} />
      {error && (
        <div role="alert" className="mt-1 space-y-1">
          <p className="text-sm text-red-400">{error}</p>
          <button
            type="button"
            onClick={start}
            className={cn(maggaGhostBtnClass, "min-h-[44px] text-magga-gold-hover")}
          >
            ลองยืนยันอีกครั้ง
          </button>
        </div>
      )}
    </div>
  );
}
