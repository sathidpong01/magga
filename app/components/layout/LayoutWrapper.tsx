"use client";

import { useParams, usePathname } from "next/navigation";
import Header from "./Header";
import Footer from "./Footer";
import { AdContainer } from "@/app/components/features/ads";
import { isStandaloneRoute } from "./standalone-routes";
import { cn } from "@/lib/cn";

const SHELL_CONTAINER = "mx-auto w-full max-w-[1280px] px-4 sm:px-6";

export default function LayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const params = useParams();
  const isMangaPage = typeof params.mangaId === "string";
  const isStandalonePage = isStandaloneRoute(pathname);

  if (isStandalonePage) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[2000] focus:rounded-lg focus:bg-magga-gold focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-magga-bg focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-magga-gold-hover focus:ring-offset-2 focus:ring-offset-magga-bg"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>
      <Header />
      <aside aria-label="โฆษณาด้านบน" className={SHELL_CONTAINER}>
        <AdContainer placement="header" />
      </aside>
      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          "w-full flex-1 py-6 focus:outline-none",
          isMangaPage ? "mx-auto max-w-none px-0 lg:max-w-[1280px] lg:px-6" : SHELL_CONTAINER
        )}
      >
        {children}
      </main>
      {!isMangaPage && (
        <aside aria-label="โฆษณาด้านล่าง" className={SHELL_CONTAINER}>
          <AdContainer placement="footer" />
        </aside>
      )}
      <Footer />
    </div>
  );
}
