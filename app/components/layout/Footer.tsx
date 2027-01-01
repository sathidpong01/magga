"use client";

import { openPrivacySettings } from "@/lib/privacy-consent";
import { useSession } from "@/lib/auth-client";
import { useState, useEffect } from "react";
import NextLink from "next/link";
import Image from "next/image";

export default function Footer() {
  const { data: session } = useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const policyLinks = [
    { label: "นโยบายความเป็นส่วนตัว", href: "/privacy" },
    { label: "ข้อตกลงในการใช้งาน", href: "/terms" },
    { label: "รายงานการละเมิด", href: "/report" },
  ];

  return (
    <footer className="mt-auto border-t border-magga-border bg-[#111113] py-8 text-magga-text-secondary sm:py-10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
          <div>
            <div className="mb-3">
              <Image
                src="/logo.svg"
                alt="MAGGA Logo"
                width={163}
                height={32}
                style={{
                  width: "auto",
                  height: "auto",
                  maxHeight: "32px",
                }}
              />
            </div>
            <p className="max-w-[440px] text-sm leading-[1.75] text-magga-text-muted">
              รวมการ์ตูนและโดจินชิแนว Furry แปลไทย
              เลือกอ่านเรื่องที่สนใจตามหมวดหมู่และแท็กได้บน MAGGA
            </p>
          </div>

          <div className="text-left md:text-right">
            <p className="mb-3 text-sm font-semibold text-magga-text">
              นโยบาย &amp; ข้อมูล
            </p>
            <div className="flex flex-col items-start gap-2.5 md:items-end">
              <button
                type="button"
                onClick={openPrivacySettings}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded bg-transparent p-0 text-sm font-semibold text-magga-text-secondary transition hover:text-magga-gold-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
              >
                ตั้งค่าความเป็นส่วนตัว
              </button>
              {policyLinks.map((link) => (
                <NextLink
                  key={link.href}
                  href={link.href}
                  className="rounded text-sm text-magga-text-secondary no-underline transition hover:text-magga-gold-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
                >
                  {link.label}
                </NextLink>
              ))}
            </div>
          </div>
        </div>

        <hr className="my-6 border-0 border-t border-white/[0.06] sm:my-7" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-magga-text-secondary">
            Copyright © {new Date().getFullYear()} MAGGA. All rights reserved.
          </p>

          <div className="flex items-center gap-5">
            <NextLink
              href="/changelog"
              className="rounded text-[0.85rem] font-medium text-magga-gold-hover no-underline transition hover:text-amber-300 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
            >
              ประวัติการอัปเดต
            </NextLink>

            <div className="flex h-7 min-w-[68px] items-center">
              {mounted && !session && (
                <NextLink
                  href="/auth/signin"
                  prefetch={false}
                  className="rounded text-xs font-semibold text-magga-text-secondary no-underline transition hover:text-magga-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
                >
                  เข้าสู่ระบบ
                </NextLink>
              )}
            </div>

            <a
              href="https://www.facebook.com/nightsu9/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded text-xs text-magga-text-secondary no-underline transition hover:text-magga-gold-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
            >
              Created by Nightsu
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
