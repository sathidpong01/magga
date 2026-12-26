import { db } from "@/db";
import {
  authors as authorsTable,
  categories as categoriesTable,
  manga as mangaTable,
  mangaContributors as mangaContributorsTable,
  mangaTags as mangaTagsTable,
  mangaUploads,
  tags as tagsTable,
} from "@/db/schema";
import { and, asc, eq, gt, inArray, isNull } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getSessionRole } from "@/lib/auth-helpers";
import LinkChip from "@/app/components/ui/LinkChip";
import Image from "next/image";
import Link from "next/link";
import MangaViewRating from "@/app/components/features/manga/MangaViewRating";
import { SuspendedMangaReader } from "./manga-content";
import { CommentSectionSkeleton } from "./loading-skeletons";
import CommentSection from "@/app/components/features/comments/LazyCommentSection";
import { cache, Suspense } from "react";
import { AdContainer } from "@/app/components/features/ads";
import ScrollToTop from "@/app/components/ui/ScrollToTop";
import ShareButton from "@/app/components/ui/ShareButton";
import ReaderStartButton from "@/app/components/ui/ReaderStartButton";
import RelatedManga from "@/app/components/features/manga/RelatedManga";
import { getSiteUrl } from "@/lib/site-url";
import { normalizeMangaPages, withMangaPageDimensions } from "@/lib/manga-pages";
import SocialLinkIcon from "@/app/components/ui/SocialLinkIcon";
import { authorSocialLinks } from "@/lib/author-social-links";

type MangaPageProps = {
  params: Promise<{
    mangaId: string;
  }>;
};

function parseSocialLinks(
  value: string | null,
): Array<{ url: string; label: string; icon: string }> {
  return authorSocialLinks({ socialLinks: value, profileUrl: null });
}

// Draft previews depend on the current viewer and must never enter the shared page cache.
export const dynamic = "force-dynamic";

// Fetch manga data with small indexed queries. Drizzle's relation query generated
// lateral JSON aggregation here, which can exceed Supabase statement timeouts.
const getMangaBySlug = cache(async (slug: string) => {
  try {
    const [manga] = await db
      .select({
        id: mangaTable.id,
        slug: mangaTable.slug,
        title: mangaTable.title,
        description: mangaTable.description,
        coverImage: mangaTable.coverImage,
        pages: mangaTable.pages,
        authorName: mangaTable.authorName,
        viewCount: mangaTable.viewCount,
        averageRating: mangaTable.averageRating,
        ratingCount: mangaTable.ratingCount,
        categoryId: mangaTable.categoryId,
        authorId: mangaTable.authorId,
        isHidden: mangaTable.isHidden,
      })
      .from(mangaTable)
      .where(eq(mangaTable.slug, slug))
      .limit(1);

    if (!manga) {
      return null;
    }

    if (manga.isHidden) {
      const session = await auth.api.getSession({
        headers: await headers(),
        query: { disableCookieCache: true },
      });
      const role = getSessionRole(session);
      if (
        !session?.user?.id ||
        session.user.banned ||
        session.user.isBanned ||
        (role !== "admin" && role !== "moderator")
      ) {
        return null;
      }
    }

    const pages = normalizeMangaPages(manga.pages);
    const missingDimensions = [...new Set(pages.filter((page) => !page.width || !page.height).map((page) => page.url))];
    const [authorRows, contributorRows, categoryRows, tagRows, dimensionRows] =
      await Promise.all([
        manga.authorId
          ? db
              .select({
                id: authorsTable.id,
                name: authorsTable.name,
                socialLinks: authorsTable.socialLinks,
              })
              .from(authorsTable)
              .where(eq(authorsTable.id, manga.authorId))
              .limit(1)
          : Promise.resolve([]),
        db
          .select({
            id: authorsTable.id,
            name: authorsTable.name,
            socialLinks: authorsTable.socialLinks,
            role: mangaContributorsTable.role,
          })
          .from(mangaContributorsTable)
          .innerJoin(
            authorsTable,
            eq(authorsTable.id, mangaContributorsTable.authorId),
          )
          .where(eq(mangaContributorsTable.mangaId, manga.id))
          .orderBy(asc(mangaContributorsTable.position)),
        manga.categoryId
          ? db
              .select({
                id: categoriesTable.id,
                name: categoriesTable.name,
              })
              .from(categoriesTable)
              .where(eq(categoriesTable.id, manga.categoryId))
              .limit(1)
          : Promise.resolve([]),
        db
          .select({
            id: tagsTable.id,
            name: tagsTable.name,
          })
          .from(mangaTagsTable)
          .innerJoin(tagsTable, eq(tagsTable.id, mangaTagsTable.tagId))
          .where(eq(mangaTagsTable.mangaId, manga.id)),
        missingDimensions.length
          ? db.select({ url: mangaUploads.url, width: mangaUploads.width, height: mangaUploads.height })
              .from(mangaUploads)
              .where(and(
                inArray(mangaUploads.url, missingDimensions),
                eq(mangaUploads.state, "ready"),
                isNull(mangaUploads.removedAt),
                gt(mangaUploads.width, 0),
                gt(mangaUploads.height, 0),
              ))
          : Promise.resolve([]),
      ]);

    return {
      ...manga,
      pages: withMangaPageDimensions(pages, dimensionRows),
      author: authorRows[0] ?? null,
      contributors: contributorRows,
      category: categoryRows[0] ?? null,
      mangaTags_mangaId: tagRows.map((tag) => ({ tag_tagId: tag })),
    };
  } catch (error) {
    console.error(`Error fetching manga ${slug}:`, error);
    throw error;
  }
});

export async function generateMetadata({
  params,
}: MangaPageProps): Promise<Metadata> {
  const { mangaId } = await params;
  let decodedSlug: string;
  try {
    decodedSlug = decodeURIComponent(mangaId);
  } catch {
    return {
      title: "ไม่พบหน้าที่ต้องการ - MAGGA",
      robots: { index: false, follow: false },
    };
  }

  const mangaData = await getMangaBySlug(decodedSlug);

  if (!mangaData) {
    return {
      title: "ไม่พบหน้าที่ต้องการ - MAGGA",
      robots: { index: false, follow: false },
    };
  }

  if (mangaData.isHidden) {
    return {
      title: "ฉบับร่าง - MAGGA",
      robots: { index: false, follow: false },
    };
  }

  const tags =
    mangaData.mangaTags_mangaId?.map((mt: any) => mt.tag_tagId) || [];

  const SENSITIVE_KEYWORDS = [
    "18+",
    "adult",
    "hentai",
    "ecchi",
    "mature",
    "smut",
    "yaoi",
    "yuri",
    "doujinshi",
    "nsfw",
  ];
  const hasSensitiveTag = tags.some((tag: any) =>
    SENSITIVE_KEYWORDS.includes(tag?.name?.toLowerCase()),
  );
  const hasSensitiveCategory =
    mangaData.category &&
    SENSITIVE_KEYWORDS.includes(mangaData.category.name.toLowerCase());
  const isSensitive = hasSensitiveTag || hasSensitiveCategory;

  const authorName =
    [
      mangaData.author?.name,
      ...mangaData.contributors.map((person) => person.name),
    ]
      .filter(Boolean)
      .join(" & ") || mangaData.authorName;
  const displayTitle = authorName
    ? `[${authorName}] - ${mangaData.title}`
    : mangaData.title;
  const description = isSensitive
    ? `อ่าน ${mangaData.title} บน MAGGA`
    : mangaData.description?.trim() || `อ่าน ${mangaData.title} บน MAGGA`;
  const canonicalPath = `/${encodeURIComponent(mangaData.slug)}`;
  const ogImage = "/android-chrome-512x512.png";

  return {
    title: displayTitle,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: `${displayTitle} - MAGGA`,
      description,
      url: canonicalPath,
      siteName: "MAGGA",
      images: [{ url: ogImage, width: 512, height: 512, alt: "MAGGA" }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${displayTitle} - MAGGA`,
      description,
      images: [ogImage],
    },
  };
}

export default async function MangaPage({ params }: MangaPageProps) {
  const { mangaId } = await params;

  let decodedSlug: string;
  try {
    decodedSlug = decodeURIComponent(mangaId);
  } catch {
    notFound();
  }

  const mangaData = await getMangaBySlug(decodedSlug);

  if (!mangaData) {
    notFound();
  }

  const manga = {
    ...mangaData,
    tags: mangaData.mangaTags_mangaId?.map((mt: any) => mt.tag_tagId) || [],
  };

  const pages = normalizeMangaPages(manga.pages);

  const baseUrl = getSiteUrl();
  const authorName =
    [manga.author?.name, ...manga.contributors.map((person) => person.name)]
      .filter(Boolean)
      .join(" & ") || manga.authorName;
  const authorCredits = [
    ...(manga.author ? [{ ...manga.author, role: "ผู้แต่ง" }] : []),
    ...manga.contributors,
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ComicStory",
    name: manga.title,
    url: `${baseUrl}/${encodeURIComponent(manga.slug)}`,
    image: manga.coverImage,
    description: manga.description || undefined,
    author: manga.author
      ? { "@type": "Person", name: manga.author.name }
      : authorName
        ? { "@type": "Person", name: authorName }
        : undefined,
    contributor: manga.contributors.map((person) => ({
      "@type": "Person",
      name: person.name,
    })),
    genre: [manga.category?.name, ...manga.tags.map((t: any) => t.name)].filter(
      Boolean,
    ),
    numberOfPages: pages.length,
    inLanguage: "th",
    isAccessibleForFree: true,
    publisher: {
      "@type": "Organization",
      name: "MAGGA",
      url: baseUrl,
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/android-chrome-512x512.png`,
      },
    },
    aggregateRating:
      Number(manga.ratingCount) > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: manga.averageRating,
            ratingCount: Number(manga.ratingCount),
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
    interactionStatistic: {
      "@type": "InteractionCounter",
      interactionType: "https://schema.org/ReadAction",
      userInteractionCount: Number(manga.viewCount),
    },
  };

  return (
    <div className="min-h-screen bg-magga-bg pb-16">
      {!manga.isHidden && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 hidden opacity-[0.12] blur-[24px] md:block">
          <Image
            src={manga.coverImage}
            alt=""
            fill
            sizes="256px"
            loading="lazy"
            style={{ objectFit: "cover" }}
          />
        </div>
        <div className="relative mx-auto max-w-[1280px] px-4 py-4 sm:px-6 md:py-8">
          {manga.isHidden && (
            <p role="status" className="mb-4 text-magga-gold-hover">
              ตัวอย่างเรื่องที่ยังไม่เผยแพร่
            </p>
          )}
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start gap-x-4 gap-y-4 md:grid-cols-[256px_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:gap-x-6 md:gap-y-3">
            <div className="md:row-span-2">
              <div className="relative aspect-[3/4] w-full max-w-[256px] overflow-hidden rounded-[10px] border border-magga-border bg-magga-surface shadow-magga-card">
                <Image
                  src={manga.coverImage}
                  alt={`ปกเรื่อง ${manga.title}`}
                  fill
                  sizes="(max-width: 899px) 30vw, 256px"
                  style={{ objectFit: "cover" }}
                  preload
                />
              </div>
            </div>
            <div className="min-w-0">
              <h1 className="mb-2 text-[1.35rem] font-bold leading-[1.45] tracking-[-0.015em] text-magga-text [overflow-wrap:anywhere] sm:text-[1.8rem] md:text-[2.5rem]">
                {manga.title}
              </h1>
              {authorCredits.map((person) => (
                <p
                  key={person.id}
                  className="mb-1 text-sm text-magga-text-secondary [overflow-wrap:anywhere]"
                >
                  {person.role}:{" "}
                  <Link
                    href={"/?author=" + encodeURIComponent(person.name)}
                    prefetch={false}
                    className="rounded text-magga-gold-hover no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
                  >
                    {person.name}
                  </Link>
                </p>
              ))}
              <p className="text-xs text-magga-text-secondary tabular-nums">
                อ่านแล้ว {Number(manga.viewCount).toLocaleString("th-TH")} ครั้ง
              </p>
              <MangaViewRating
                key={manga.id + ":header"}
                mangaId={manga.id}
                initialViewCount={Number(manga.viewCount)}
                initialAverageRating={manga.averageRating}
                initialRatingCount={Number(manga.ratingCount)}
                hideInteractive
                trackViewOnMount={!manga.isHidden}
              />
              <div className="flex flex-wrap items-center gap-2">
                <ReaderStartButton
                  mangaId={manga.id}
                  totalPages={pages.length}
                />
                <ShareButton title={manga.title} slug={manga.slug} />
              </div>
            </div>
            <section
              aria-label="ข้อมูลเรื่องและเครดิต"
              className="col-span-full min-w-0 text-magga-text-secondary md:col-start-2"
            >
              {manga.description && (
                <p className="mb-2.5 whitespace-pre-wrap leading-[1.75] [overflow-wrap:anywhere]">
                  {manga.description}
                </p>
              )}
              <div className="mb-2.5 flex flex-wrap gap-2">
                {manga.category && (
                  <LinkChip
                    label={manga.category.name}
                    href={"/category/" + encodeURIComponent(manga.category.name)}
                  />
                )}
                {manga.mangaTags_mangaId.map(({ tag_tagId: tag }) => (
                  <LinkChip
                    key={tag.id}
                    label={tag.name}
                    href={"/tag/" + encodeURIComponent(tag.name)}
                  />
                ))}
              </div>
              {authorCredits.map((person) => {
                const links = parseSocialLinks(person.socialLinks);
                if (links.length === 0) return null;
                return (
                  <div key={person.id} className="mb-2.5 [overflow-wrap:anywhere]">
                    <p className="text-xs font-medium text-magga-text-muted">
                      ช่องทางติดตาม {person.name}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {links.map((link) => (
                        <a
                          key={link.url}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-1.5 text-sm font-medium text-magga-text no-underline transition hover:border-magga-gold/50 hover:bg-magga-gold/10 hover:text-magga-gold-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
                        >
                          <SocialLinkIcon url={link.url} />
                          <span>{link.label || person.name}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          </div>
        </div>
      </section>

      <div
        id="reader-start"
        className="mx-auto mt-4 max-w-[1280px] scroll-mt-[72px] px-0 lg:px-6"
      >
        <SuspendedMangaReader
          mangaId={manga.id}
          mangaTitle={manga.title}
          mangaSlug={manga.slug}
          remember={!manga.isHidden}
          pages={pages}
        />
      </div>
      <div className="mx-auto max-w-[1280px] px-0 lg:px-6">
        <div className="mt-8 flex flex-col items-center">
          <div className="w-full max-w-none px-4 sm:px-6 lg:max-w-[1000px] lg:px-0">
            <AdContainer placement="manga-end" />
          </div>
        </div>
        {!manga.isHidden && (
          <div className="mx-auto mt-6 max-w-[800px] px-4 sm:px-6 lg:px-0">
            <MangaViewRating
              key={manga.id + ":rating"}
              mangaId={manga.id}
              initialViewCount={Number(manga.viewCount)}
              initialAverageRating={manga.averageRating}
              initialRatingCount={Number(manga.ratingCount)}
            />
          </div>
        )}
        {!manga.isHidden && (
          <div className="mx-auto w-full max-w-none px-4 sm:px-6 lg:max-w-[1000px] lg:px-0">
            <RelatedManga mangaId={manga.id} />
          </div>
        )}
        {!manga.isHidden && (
          <div className="mx-auto mt-8 max-w-[800px] px-4 sm:px-6 lg:px-0">
            <Suspense fallback={<CommentSectionSkeleton />}>
              <CommentSection mangaId={manga.id} />
            </Suspense>
          </div>
        )}
      </div>

      <ScrollToTop />
    </div>
  );
}
