"use client";

import Link from "next/link";
import { Home } from "lucide-react";
import { MaggaGlassButton } from "@/app/components/ui/primitives";

export default function NotFound() {
  return (
    <div className="relative flex min-h-[56vh] items-center justify-center bg-transparent py-14 text-center text-magga-text md:py-20">
      <div className="relative z-10 mx-auto w-full max-w-[900px] px-4 md:px-6">
        <h1 className="mb-3 text-[5.5rem] font-bold leading-none tracking-normal text-magga-gold drop-shadow-[0_10px_28px_rgba(0,0,0,0.55)] md:text-[8.5rem]">
          404
        </h1>

        <h2 className="mb-3 text-2xl font-bold text-magga-text sm:text-3xl">
          ไม่พบหน้าที่ต้องการ
        </h2>

        <p className="mx-auto mb-8 max-w-[600px] text-base leading-[1.75] text-magga-text-secondary sm:text-[1.05rem]">
          ลิงก์นี้อาจถูกลบ ย้ายที่อยู่ หรือยังไม่มีผลงานนี้ในคลัง MAGGA
        </p>

        <MaggaGlassButton
          asChild
          tone="gold"
          material="tinted"
          size="lg"
          icon={<Home className="h-5 w-5" />}
          iconPosition="start"
          className="rounded-full px-8 text-[1.1rem] font-bold shadow-[0_0_20px_rgba(217,119,6,0.3)] hover:shadow-[0_0_30px_rgba(251,191,36,0.5)]"
        >
          <Link href="/" className="no-underline">
            กลับหน้าแรก
          </Link>
        </MaggaGlassButton>
      </div>
    </div>
  );
}
