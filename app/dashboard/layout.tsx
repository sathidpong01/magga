import DashboardListMemory from "@/app/components/dashboard/DashboardListMemory";
import { Suspense } from "react";
import type { Metadata } from "next";
import UnifiedDashboardSidebar from "@/app/components/layout/UnifiedDashboardSidebar";

export const metadata: Metadata = {
  title: "แดชบอร์ด - MAGGA",
  description: "จัดการผลงานและกิจกรรมของคุณบน MAGGA",
  robots: { index: false, follow: false },
  openGraph: {
    title: "แดชบอร์ด - MAGGA",
    description: "จัดการผลงานและกิจกรรมของคุณบน MAGGA",
  },
  twitter: {
    title: "แดชบอร์ด - MAGGA",
    description: "จัดการผลงานและกิจกรรมของคุณบน MAGGA",
  },
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense fallback={null}>
        <DashboardListMemory />
      </Suspense>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[2000] focus:rounded-lg focus:bg-magga-gold focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-magga-bg focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-magga-gold-hover focus:ring-offset-2 focus:ring-offset-magga-bg"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>
      <div
        className="flex min-h-screen bg-[#141416] text-[#f4f4f5]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 10% 0%, rgba(217, 119, 6, 0.05), transparent 40%), radial-gradient(circle at 90% 10%, rgba(255, 255, 255, 0.02), transparent 30%)",
        }}
      >
        <UnifiedDashboardSidebar />
        <main
          id="main-content"
          tabIndex={-1}
          className="w-full min-w-0 flex-1 px-4 py-4 pt-[72px] focus:outline-none sm:px-6 md:px-7 md:py-5 md:pt-5 lg:px-8"
        >
          <div className="mx-auto w-full xl:max-w-[1520px]">{children}</div>
        </main>
      </div>
    </>
  );
}
