"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Modal, MaggaGlassButton } from "@/app/components/ui/primitives";

export default function AgeVerificationModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const isVerified = localStorage.getItem("isAgeVerified");
      if (!isVerified) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  const handleVerify = () => {
    try {
      localStorage.setItem("isAgeVerified", "true");
    } catch {
      /* Confirmation remains valid for this mounted page session. */
    }
    window.dispatchEvent(new Event("magga-age-verified"));
    setOpen(false);
  };

  const handleExit = () => {
    window.location.href = "https://www.google.com";
  };

  return (
    <Modal
      open={open}
      disableBackdropClose
      ariaLabelledBy="age-verification-title"
      ariaDescribedBy="age-verification-description"
      maxWidth="xs"
      className="relative max-w-[440px] rounded-2xl border border-amber-600/25 bg-gradient-to-br from-[#1e1e22] to-[#141416] p-8 text-center shadow-[0_20px_40px_-12px_rgba(0,0,0,0.8)]"
    >
      <div className="absolute top-0 right-0 left-0 h-0.5 bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />

      <p className="mb-4 text-[1.1rem] font-semibold tracking-[2px] text-[#f59e0b] uppercase">
        ยืนยันอายุ
      </p>

      <div className="mb-4 flex justify-center">
        <Image
          src="/age18ver.webp"
          alt="Age Verification"
          width={160}
          height={140}
          priority
          style={{ objectFit: "contain" }}
        />
      </div>

      <h2
        id="age-verification-title"
        className="mb-3 bg-gradient-to-br from-[#fbbf24] via-[#f59e0b] to-[#fbbf24] bg-clip-text text-[1.6rem] font-bold text-transparent"
      >
        คุณอายุ 18 ปีขึ้นไปหรือไม่?
      </h2>

      <p
        id="age-verification-description"
        className="mb-8 px-2 text-sm leading-[1.75] text-white/60"
      >
        หน้านี้อาจมีเนื้อหาที่ไม่เหมาะสมสำหรับผู้ที่อายุต่ำกว่า 18 ปี
      </p>

      <div className="flex justify-center gap-4 px-2">
        <MaggaGlassButton
          tone="neutral"
          size="lg"
          onClick={handleExit}
          className="min-w-[110px] rounded-full px-8 text-base font-semibold"
        >
          ไม่ใช่
        </MaggaGlassButton>
        <MaggaGlassButton
          tone="gold"
          size="lg"
          onClick={handleVerify}
          className="min-w-[130px] rounded-full px-10 text-base font-bold"
        >
          ใช่
        </MaggaGlassButton>
      </div>
    </Modal>
  );
}
