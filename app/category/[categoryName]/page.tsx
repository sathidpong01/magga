import { notFound } from "next/navigation";
import Link from "next/link";
import { X } from "lucide-react";
import MangaCard from "@/app/components/features/manga/MangaCard";
import { MaggaGlassButton } from "@/app/components/ui/primitives";
import { getMangasByCategoryName } from "@/lib/manga-list";
import { decodeTaxonomyPageParam } from "@/lib/taxonomy-route-param";
import type { Metadata } from "next";
import { normalizeMangaQuery } from "@/lib/manga-query";

type CategoryPageProps = {
  searchParams?: Promise<{ page?: string | string[] }>;
  params: Promise<{
    categoryName: string;
  }>;
};

// ISR: Revalidate every 1 hour
export const revalidate = 3600;

export async function generateMetadata({
  params,
  searchParams,
}: CategoryPageProps): Promise<Metadata> {
  const { categoryName } = await params;
  const category = await getMangasByCategoryName(categoryName);
  const currentPage = normalizeMangaQuery({
    page: Number((await searchParams)?.page || 1),
  }).page;
  const title = `หมวดหมู่: ${categoryName} - MAGGA`;
  const description = `รวมการ์ตูนหมวด ${categoryName} ที่อ่านได้บน MAGGA`;
  const canonical = `/category/${encodeURIComponent(categoryName)}`;
  return {
    title,
    description,
    alternates: { canonical },
    robots: {
      index: currentPage === 1 && Boolean(category?.mangas.length),
      follow: true,
    },
    openGraph: { title, description, url: canonical },
    twitter: { title, description },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const categoryName = decodeTaxonomyPageParam((await params).categoryName);

  const page = normalizeMangaQuery({
    page: Number((await searchParams)?.page || 1),
  }).page;
  const category = await getMangasByCategoryName(categoryName, page);

  if (!category) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-[1536px] px-4 py-5 sm:px-6 md:py-7">
      {/* Breadcrumbs matching Tailspace style */}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.88rem]">
        <Link
          href="/"
          className="font-medium text-magga-gold-hover no-underline hover:underline"
        >
          หน้าแรก
        </Link>
        <span className="select-none text-[0.85rem] text-magga-text-muted">
          &gt;
        </span>
        <span className="text-[0.88rem] text-magga-text-secondary">
          หมวดหมู่
        </span>
        <span className="select-none text-[0.85rem] text-magga-text-muted">
          &gt;
        </span>
        <span className="text-[0.88rem] font-semibold text-magga-text">
          {category.name}
        </span>
      </div>

      {/* Tailspace Hero Card */}
      <div className="mb-7 rounded-[14px] border border-white/[0.08] bg-[#17181c] p-5 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[1.6rem] font-bold leading-[1.75] text-white sm:text-[2rem]">
              {category.name}
            </h1>

            <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/[0.08] px-3 py-0.5 text-[0.78rem] font-medium text-amber-400">
              หมวดหมู่
            </span>
          </div>

          <MaggaGlassButton
            asChild
            tone="neutral"
            size="sm"
            icon={<X className="h-4 w-4" />}
            iconPosition="start"
            className="rounded-full border-white/[0.08] bg-white/[0.05] px-3.5 text-[0.8rem] font-medium text-magga-text-secondary hover:bg-white/10 hover:text-white"
          >
            <Link href="/" className="no-underline">
              แสดงผลงานทั้งหมด
            </Link>
          </MaggaGlassButton>
        </div>

        <p className="mt-2 text-[0.88rem] text-magga-text-secondary">
          แสดง {category.mangas.length} เรื่อง ในหมวดหมู่นี้
        </p>
        <p className="mt-1 text-sm text-magga-text-secondary">
          รวมการ์ตูนหมวด {category.name} ที่อ่านได้บน MAGGA
        </p>
      </div>

      {/* Manga Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 md:gap-5 lg:grid-cols-5">
        {category.mangas.map((manga) => (
          <div key={manga.id}>
            <MangaCard manga={manga} />
          </div>
        ))}
      </div>
      <nav
        aria-label="หน้ารายการ"
        className="mt-6 flex items-center gap-6"
      >
        {page > 1 && (
          <Link
            href={`/category/${encodeURIComponent(categoryName)}?page=${page - 1}`}
            prefetch={false}
            className="inline-flex min-h-[44px] items-center text-magga-gold-hover no-underline hover:underline"
          >
            ก่อนหน้า
          </Link>
        )}
        <span className="text-magga-text-secondary">หน้า {page}</span>
        {category.hasMore && (
          <Link
            href={`/category/${encodeURIComponent(categoryName)}?page=${page + 1}`}
            prefetch={false}
            className="inline-flex min-h-[44px] items-center text-magga-gold-hover no-underline hover:underline"
          >
            ถัดไป
          </Link>
        )}
      </nav>
    </div>
  );
}
