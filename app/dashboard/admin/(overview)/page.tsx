import { readAdminOverview, boundedAdminCount } from "@/lib/admin-overview";
import { readViewSummaries } from "@/lib/admin-view-history";
import MangaViewHistory from "@/app/components/dashboard/MangaViewHistory";
import { requireAdminPage, isAdminRole } from "@/lib/auth-helpers";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { manga as mangaTable } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import {
  BookOpen,
  ClipboardList,
  FilePenLine,
  FolderKanban,
  MessageSquare,
  Tag,
  Users,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import {
  DashboardPageHeader,
  DashboardStat,
  DashboardSurface,
} from "@/app/components/dashboard/system";

// Dynamic rendering for real-time data
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ภาพรวมผู้ดูแล - MAGGA",
  description: "ภาพรวมการจัดการเนื้อหาและชุมชน MAGGA",
  openGraph: {
    title: "ภาพรวมผู้ดูแล - MAGGA",
    description: "ภาพรวมการจัดการเนื้อหาและชุมชน MAGGA",
  },
  twitter: {
    title: "ภาพรวมผู้ดูแล - MAGGA",
    description: "ภาพรวมการจัดการเนื้อหาและชุมชน MAGGA",
  },
};

export default async function AdminPage() {
  await requireAdminPage();
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  if (!isAdminRole(session)) {
    redirect("/auth/signin?callbackUrl=/dashboard/admin");
  }

  const [counts, topManga] = await Promise.all([
    readAdminOverview(),
    db
      .select({
        id: mangaTable.id,
        title: mangaTable.title,
        slug: mangaTable.slug,
        viewCount: mangaTable.viewCount,
        coverImage: mangaTable.coverImage,
      })
      .from(mangaTable)
      .where(eq(mangaTable.isHidden, false))
      .orderBy(desc(mangaTable.viewCount), desc(mangaTable.id))
      .limit(10),
  ]);
  const viewHistory = await readViewSummaries(topManga.map((manga) => manga.id));
  const totalManga = boundedAdminCount(counts.manga),
    totalCategories = boundedAdminCount(counts.categories),
    totalTags = boundedAdminCount(counts.tags),
    draftManga = boundedAdminCount(counts.drafts),
    totalUsers = boundedAdminCount(counts.users),
    totalComments = boundedAdminCount(counts.comments),
    pendingSubmissions = boundedAdminCount(counts.pending);

  const stats = [
    {
      label: "มังงะทั้งหมด",
      value: totalManga,
      icon: <BookOpen />,
      href: "/dashboard/admin/manga",
    },
    {
      label: "ฉบับร่าง",
      value: draftManga,
      icon: <FilePenLine />,
      href: "/dashboard/admin/manga?status=hidden",
    },
    {
      label: "รายการรอตรวจ",
      value: pendingSubmissions,
      icon: <ClipboardList />,
      href: "/dashboard/admin/submissions?status=PENDING",
    },
    {
      label: "ผู้ใช้ทั้งหมด",
      value: totalUsers,
      icon: <Users />,
      href: "/dashboard/admin/users",
    },
    {
      label: "คอมเมนต์",
      value: totalComments,
      icon: <MessageSquare />,
      href: "/dashboard/admin/comments",
    },
    {
      label: "หมวดหมู่",
      value: totalCategories,
      icon: <FolderKanban />,
      href: "/dashboard/admin/metadata",
    },
    {
      label: "แท็ก",
      value: totalTags,
      icon: <Tag />,
      href: "/dashboard/admin/metadata?tab=tags",
    },
  ];
  const queue = [
    {
      label: "ฝากลงรอตรวจ",
      value: pendingSubmissions,
      href: "/dashboard/admin/submissions?status=PENDING",
    },
    {
      label: "รายงานคอมเมนต์",
      value: boundedAdminCount(counts.reports),
      href: "/dashboard/admin/comments?reports=open",
    },
    {
      label: "ข้อเสนอ MCP",
      value: boundedAdminCount(counts.proposals),
      href: "/dashboard/admin/mcp-drafts?status=pending",
    },
  ];

  return (
    <div className="flex flex-col gap-2" data-overview>
      <DashboardPageHeader
        eyebrow="ADMIN WORKSPACE"
        title="ภาพรวมการดูแลระบบ"
        className="mb-0 [&_h1]:text-[1.75rem]"
      />

      <div className="flex min-h-[40px] flex-wrap items-center gap-2 sm:gap-4">
        <span className="text-sm text-[#a1a1aa]">งานรอดำเนินการ</span>
        {queue.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            prefetch={false}
            className="no-underline"
          >
            <div className="flex min-h-[40px] items-center gap-2 rounded-lg border border-white/[0.08] bg-[#1e1e22] px-2.5 transition-colors hover:border-[#d97706]">
              <span className="text-sm text-[#a1a1aa]">{item.label}</span>
              <span className="font-bold text-[#f59e0b] tabular-nums">
                {item.value}
              </span>
            </div>
          </Link>
        ))}
      </div>

      <div
        data-overview-kpis
        className="grid grid-cols-12 gap-2 lg:grid-cols-7"
      >
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={
              index === 6
                ? "col-span-12 sm:col-span-4 lg:col-span-1"
                : index >= 4
                  ? "col-span-6 sm:col-span-4 lg:col-span-1"
                  : "col-span-6 sm:col-span-3 lg:col-span-1"
            }
          >
            <DashboardStat {...stat} compact />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <DashboardSurface className="p-2.5">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-[#f4f4f5]">
                เรื่องยอดนิยม 3 อันดับแรก
              </h2>
              <span className="text-xs whitespace-nowrap text-[#a1a1aa]">
                ยอดอ่านสะสม
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {topManga.slice(0, 3).map((manga, index) => (
                <div
                  key={manga.id}
                  className="min-w-0 rounded-[10px] border border-white/[0.08] bg-[#24242a] p-2"
                >
                  <Link
                    href={`/${manga.slug || manga.id}`}
                    prefetch={false}
                    className="block min-w-0 no-underline"
                  >
                    <div
                      data-overview-cover
                      className="relative mx-auto aspect-[3/4] w-full max-w-[240px] overflow-hidden rounded-[10px] bg-[#141416] sm:max-w-full lg:max-w-[clamp(120px,calc(75dvh-345px),270px)]"
                    >
                      {manga.coverImage ? (
                        <Image
                          src={manga.coverImage}
                          alt={manga.title}
                          fill
                          sizes="(max-width: 600px) 240px, 20vw"
                          className="object-cover"
                        />
                      ) : null}
                      <span className="absolute top-2 left-2 flex h-[26px] items-center rounded-md bg-[#141416]/90 px-1.5 text-[0.8rem] font-semibold text-[#f59e0b]">
                        #{index + 1}
                      </span>
                    </div>
                    <h3
                      title={manga.title}
                      className="mt-1.5 min-h-[20px] truncate text-[0.85rem] leading-[1.75] font-semibold text-[#f4f4f5]"
                    >
                      {manga.title}
                    </h3>
                    <p className="text-[0.8rem] leading-[1.75] font-bold text-[#f59e0b] tabular-nums">
                      {manga.viewCount?.toLocaleString() || 0} ครั้ง
                    </p>
                  </Link>
                  <div className="mt-1 border-t border-white/[0.08] pt-1">
                    <MangaViewHistory
                      id={manga.id}
                      title={manga.title}
                      initial={viewHistory[manga.id]}
                    />
                  </div>
                </div>
              ))}
            </div>
          </DashboardSurface>
        </div>

        <div className="lg:col-span-5">
          <DashboardSurface className="p-2.5">
            <h2 className="mb-2 text-base font-bold text-[#f4f4f5]">
              อันดับ 4–10
            </h2>
            <div className="flex flex-col gap-1">
              {topManga.slice(3).map((manga, index) => (
                <div
                  key={manga.id}
                  data-overview-ranking
                  className="flex min-h-[62px] items-center gap-2 rounded-lg border border-white/[0.08] bg-[#24242a] px-2 py-0.5"
                >
                  <Link
                    href={`/${manga.slug || manga.id}`}
                    prefetch={false}
                    className="flex min-w-0 flex-1 items-center gap-2 no-underline"
                  >
                    <span className="w-6 shrink-0 text-xs font-bold text-[#a1a1aa]">
                      #{index + 4}
                    </span>
                    <div className="relative h-[40px] w-[30px] shrink-0 overflow-hidden rounded bg-[#141416]">
                      {manga.coverImage ? (
                        <Image
                          src={manga.coverImage}
                          alt={manga.title}
                          fill
                          sizes="30px"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        title={manga.title}
                        className="truncate text-[0.8rem] leading-[1.75] font-semibold text-[#f4f4f5]"
                      >
                        {manga.title}
                      </p>
                      <p className="text-xs leading-[1.75] text-[#a1a1aa] tabular-nums">
                        {manga.viewCount?.toLocaleString() || 0} ครั้ง
                      </p>
                    </div>
                  </Link>
                  <div className="w-[108px] shrink-0 sm:w-[128px]">
                    <MangaViewHistory
                      id={manga.id}
                      title={manga.title}
                      initial={viewHistory[manga.id]}
                    />
                  </div>
                </div>
              ))}
            </div>
          </DashboardSurface>
        </div>
      </div>
    </div>
  );
}
