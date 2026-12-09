"use client";

import { useParams, usePathname } from "next/navigation";
import Header from "./Header";
import Footer from "./Footer";
import { AdContainer } from "@/app/components/features/ads";
import { isStandaloneRoute } from "./standalone-routes";
import { cn } from "@/lib/cn";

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
      <Header />
      <aside
        aria-label="โฆษณาด้านบน"
        className="mx-auto w-full max-w-[1200px] px-4 sm:px-6"
      >
        <AdContainer placement="header" />
      </aside>
      <main
        className={cn(
          "mx-auto w-full flex-1 py-6",
          isMangaPage ? "max-w-none px-0 lg:max-w-[1200px] lg:px-6" : "max-w-[1200px] px-4 sm:px-6"
        )}
      >
        {children}
      </main>
      {!isMangaPage && (
        <aside
          aria-label="โฆษณาด้านล่าง"
          className="mx-auto w-full max-w-[1200px] px-4 sm:px-6"
        >
          <AdContainer placement="footer" />
        </aside>
      )}
      <Footer />
    </div>
  );
}
