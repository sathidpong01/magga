"use client";

import { useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { X } from "lucide-react";
import { Alert, Portal } from "@/app/components/ui/primitives";
import { CONSENT_CHANGED, OPEN_PRIVACY_SETTINGS, consentFromCookies, consumePrivacySettingsRequest } from "@/lib/privacy-consent";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savingRef = useRef(false);
  const firstButton = useRef<HTMLButtonElement | null>(null);
  const pendingFocus = useRef(false);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const open = () => {
      consumePrivacySettingsRequest();
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      pendingFocus.current = true;
      setVisible(true);
      setError("");
    };
    window.addEventListener(OPEN_PRIVACY_SETTINGS, open);
    if (consumePrivacySettingsRequest()) open();
    return () => {
      window.removeEventListener(OPEN_PRIVACY_SETTINGS, open);
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      pendingFocus.current = false;
      return;
    }
    const focusNow = () => {
      if (firstButton.current && pendingFocus.current) {
        pendingFocus.current = false;
        firstButton.current.focus();
      }
    };
    focusNow();
    const timer = window.setTimeout(focusNow, 0);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !savingRef.current) {
        setVisible(false);
        setError("");
        opener.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [visible]);

  const save = async (statistics: boolean) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      const wasAccepted = consentFromCookies(document.cookie) === true;
      const response = await fetch("/api/privacy/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statistics }),
      });
      if (!response.ok) throw new Error("Consent request failed");
      if (consentFromCookies(document.cookie) !== statistics) {
        setError("บันทึกตัวเลือกไม่สำเร็จ กรุณาเปิดใช้งานคุกกี้ในเบราว์เซอร์แล้วลองใหม่อีกครั้ง");
        return;
      }
      try {
        localStorage.removeItem("cookieConsent");
        localStorage.setItem("magga-consent-updated", String(Date.now()));
      } catch {
        /* The server cookie is the source of truth. */
      }
      window.dispatchEvent(new Event(CONSENT_CHANGED));
      setVisible(false);
      opener.current?.focus();
      if (wasAccepted && !statistics) window.location.reload();
    } catch {
      setError("บันทึกตัวเลือกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (!visible) return null;
  return (
    <Portal>
      <section
        role="region"
        aria-labelledby="privacy-choice-title"
        aria-describedby="privacy-choice-description"
        aria-busy={saving}
        className="fixed bottom-3 left-3 z-[1300] box-border max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-[420px] overflow-y-auto rounded-[10px] border border-white/[0.08] bg-[#1e1e22] p-4 text-[#f4f4f5] shadow-[0_25px_60px_rgba(0,0,0,0.5)] md:bottom-5 md:left-5"
      >
        <div className="flex min-h-[44px] items-center justify-between gap-2">
          <h2 id="privacy-choice-title" className="text-base font-bold">
            ความเป็นส่วนตัวของคุณ
          </h2>
          <button
            type="button"
            aria-label="ปิดการตั้งค่าความเป็นส่วนตัว"
            disabled={saving}
            onClick={() => {
              setVisible(false);
              setError("");
              opener.current?.focus();
            }}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-[#f4f4f5] disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p id="privacy-choice-description" className="mt-2 text-sm leading-[1.75] text-[#a1a1aa]">
          เว็บไซต์ใช้คุกกี้จำเป็นสำหรับเข้าสู่ระบบและคอมเมนต์ ยอดอ่านพื้นฐานนับได้โดยไม่ใช้คุกกี้ระบุตัวผู้อ่าน ส่วนการวิเคราะห์การใช้งานและสถิติโฆษณาเพิ่มเติมจะทำงานเมื่อคุณอนุญาตเท่านั้น
        </p>
        <NextLink
          href="/privacy"
          className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#f59e0b] underline-offset-4 hover:underline"
        >
          อ่านนโยบายความเป็นส่วนตัว
        </NextLink>
        <p className="mb-3 text-xs text-[#a1a1aa]">
          เปลี่ยนการตั้งค่าได้ที่ “ตั้งค่าความเป็นส่วนตัว” ท้ายเว็บ (บันทึกไว้ 180 วัน)
        </p>
        {error && (
          <Alert severity="error" className="mb-3">
            {error}
          </Alert>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            ref={(el) => {
              firstButton.current = el;
              if (el && pendingFocus.current) {
                pendingFocus.current = false;
                queueMicrotask(() => el.focus());
              }
            }}
            type="button"
            disabled={saving}
            onClick={() => void save(false)}
            className="min-h-[44px] flex-[1_1_160px] cursor-pointer rounded-lg border border-white/[0.14] bg-white/[0.03] px-3 py-2 text-sm font-semibold text-[#f4f4f5] transition hover:border-[#d97706]/50 hover:text-[#f59e0b] disabled:opacity-45"
          >
            ใช้เฉพาะที่จำเป็น
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void save(true)}
            className="min-h-[44px] flex-[1_1_160px] cursor-pointer rounded-lg border border-white/[0.14] bg-white/[0.03] px-3 py-2 text-sm font-semibold text-[#f4f4f5] transition hover:border-[#d97706]/50 hover:text-[#f59e0b] disabled:opacity-45"
          >
            อนุญาตคุกกี้วัดผล
          </button>
        </div>
      </section>
    </Portal>
  );
}
