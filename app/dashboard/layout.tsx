import DashboardListMemory from "@/app/components/dashboard/DashboardListMemory";
import { Suspense } from "react";
import type { Metadata } from "next";
import UnifiedDashboardSidebar from "@/app/components/layout/UnifiedDashboardSidebar";

export const metadata: Metadata = {
  title: "แดชบอร์ด - MAGGA",
  description: "จัดการผลงานและกิจกรรมของคุณบน MAGGA",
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
      <div
        className="flex min-h-screen bg-[#141416] text-[#f4f4f5]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 10% 0%, rgba(217, 119, 6, 0.05), transparent 40%), radial-gradient(circle at 90% 10%, rgba(255, 255, 255, 0.02), transparent 30%)",
        }}
      >
        <UnifiedDashboardSidebar />
        <main className="w-full min-w-0 flex-1 px-4 py-4 pt-[72px] sm:px-6 md:px-7 md:py-5 md:pt-5 lg:px-8">
          <div className="mx-auto w-full xl:max-w-[1520px]">{children}</div>
        </main>
      </div>
    </>
  );
}
