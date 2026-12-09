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
    <footer className="mt-auto border-t border-white/[0.08] bg-[#111113] px-4 py-8 text-[#a1a1aa] sm:py-10">
      <div className="mx-auto max-w-[1200px] px-0 sm:px-2">
        <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
          <div>
            <div className="mb-3">
              <Image
                src="/logo.svg"
                alt="MAGGA Logo"
                width={110}
                height={32}
                style={{
                  width: "auto",
                  height: "auto",
                  maxHeight: "32px",
                }}
              />
            </div>
            <p className="max-w-[440px] text-sm leading-[1.75] text-[#8e8e93]">
              รวมการ์ตูนและโดจินชิแนว Furry แปลไทย
              เลือกอ่านเรื่องที่สนใจตามหมวดหมู่และแท็กได้บน MAGGA
            </p>
          </div>

          <div className="text-left md:text-right">
            <p className="mb-3 text-sm font-semibold text-[#e4e4e7]">
              นโยบาย & ข้อมูล
            </p>
            <div className="flex flex-col items-start gap-2.5 md:items-end">
              <button
                type="button"
                onClick={openPrivacySettings}
                className="inline-flex min-h-[44px] cursor-pointer items-center bg-transparent p-0 text-sm font-semibold text-[#a1a1aa] transition hover:text-[#f59e0b]"
              >
                ตั้งค่าความเป็นส่วนตัว
              </button>
              {policyLinks.map((link) => (
                <NextLink
                  key={link.href}
                  href={link.href}
                  className="text-sm text-[#a1a1aa] no-underline transition hover:text-[#f59e0b] hover:underline"
                >
                  {link.label}
                </NextLink>
              ))}
            </div>
          </div>
        </div>

        <hr className="my-6 border-0 border-t border-white/[0.06] sm:my-7" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-[#a1a1aa]">
            Copyright © {new Date().getFullYear()} MAGGA. All rights reserved.
          </p>

          <div className="flex items-center gap-5">
            <NextLink
              href="/changelog"
              className="text-[0.85rem] font-medium text-[#f59e0b] no-underline transition hover:text-[#fbbf24] hover:underline"
            >
              Changelog
            </NextLink>

            <div className="min-w-[50px]">
              {mounted && !session && (
                <NextLink
                  href="/auth/signin"
                  prefetch={false}
                  className="text-xs font-semibold text-[#a1a1aa] no-underline transition hover:text-[#f4f4f5]"
                >
                  Sign In
                </NextLink>
              )}
            </div>

            <a
              href="https://www.facebook.com/nightsu9/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#a1a1aa] no-underline transition hover:text-[#f59e0b] hover:underline"
            >
              Create by Nightsu ❤️
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
