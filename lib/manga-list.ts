import "server-only";

import { unstable_cache } from "next/cache";
import { and, asc, desc, eq, inArray, notExists, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  authors as authorsTable,
  categories as categoriesTable,
  manga as mangaTable,
  mangaTags as mangaTagsTable,
  tags as tagsTable,
} from "@/db/schema";
import { literalSearchPattern, normalizeMangaQuery } from "@/lib/manga-query";

export const DEFAULT_MANGA_PAGE_SIZE = 12;

export type AuthorProfile = {
  name: string;
  profileUrl: string | null;
  socialLinks: Array<{ url: string; label: string; icon?: string }> | null;
  mangaCount: number;
  hasAuthorRecord: boolean;
};

export const getAuthorProfile = unstable_cache(
  async (authorName: string): Promise<AuthorProfile | null> => {
    if (!authorName?.trim()) return null;

    // 1. Find author in authors table
    const [author] = await db
      .select({
        id: authorsTable.id,
        name: authorsTable.name,
        profileUrl: authorsTable.profileUrl,
        socialLinks: authorsTable.socialLinks,
      })
      .from(authorsTable)
      .where(sql`lower(${authorsTable.name}) = lower(${authorName.trim()})`)
      .limit(1);

    // 2. Count published mangas by author
    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(mangaTable)
      .where(
        and(
          eq(mangaTable.isHidden, false),
          sql`(lower(${mangaTable.authorName}) = lower(${authorName.trim()}) OR ${author ? eq(mangaTable.authorId, author.id) : sql`false`} OR EXISTS (
            SELECT 1 FROM public.manga_contributors mc
            WHERE mc.manga_id = "manga"."id"
              AND mc.author_id = ${author?.id ?? "00000000-0000-0000-0000-000000000000"}
          ))`,
        ),
      );

    let parsedSocialLinks: Array<{
      url: string;
      label: string;
      icon?: string;
    }> | null = null;
    if (author?.socialLinks) {
      try {
        const parsed = JSON.parse(author.socialLinks);
        if (Array.isArray(parsed)) {
          parsedSocialLinks = parsed.filter((link) => Boolean(link.url));
        }
      } catch {
        parsedSocialLinks = null;
      }
    }

    return {
      name: author?.name || authorName.trim(),
      profileUrl: author?.profileUrl || null,
      socialLinks: parsedSocialLinks,
      mangaCount: countResult[0]?.count || 0,
      hasAuthorRecord: Boolean(author),
    };
  },
  ["author-profile"],
  { revalidate: 300, tags: ["authors", "manga-list"] },
);

const mangaCardColumns = {
  id: mangaTable.id,
  slug: mangaTable.slug,
  title: mangaTable.title,
  coverImage: mangaTable.coverImage,
  viewCount: mangaTable.viewCount,
  averageRating: mangaTable.averageRating,
  categoryId: mangaTable.categoryId,
  authorName: sql<
    string | null
  >`coalesce(${authorsTable.name}, ${mangaTable.authorName})`,
  tags: sql<Array<{ id: string; name: string }>>`coalesce((
    SELECT json_agg(json_build_object('id', tag.id, 'name', tag.name))
    FROM public.manga_tags AS link
    JOIN public.tags AS tag ON tag.id = link.tag_id
    WHERE link.manga_id = ${mangaTable.id}
  ), '[]'::json)`,
};

function withCategoryName<T extends { categoryName: string | null }>({ categoryName, ...manga }: T) {
  return { ...manga, category: categoryName ? { name: categoryName } : null };
}

// A single bounded public lookup validates restored browser lists after content withdrawal.
export const getPublicMangaCardsByIds = unstable_cache(
  async (ids: string[]) => {
    if (!ids.length) return [];
    const rows = await db
      .select({ ...mangaCardColumns, categoryName: categoriesTable.name })
      .from(mangaTable)
      .leftJoin(authorsTable, eq(authorsTable.id, mangaTable.authorId))
      .leftJoin(categoriesTable, eq(categoriesTable.id, mangaTable.categoryId))
      .where(and(inArray(mangaTable.id, ids), eq(mangaTable.isHidden, false)));
    const byId = new Map(rows.map((row) => [row.id, withCategoryName(row)]));
    return ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  },
  ["public-card-restore-v1"],
  { revalidate: 300, tags: ["manga-list"] },
);

export const getRelatedManga = unstable_cache(
  async (id: string) => {
    const [source] = await db
      .select({
        authorId: mangaTable.authorId,
        authorName: mangaTable.authorName,
      })
      .from(mangaTable)
      .where(and(eq(mangaTable.id, id), eq(mangaTable.isHidden, false)))
      .limit(1);
    if (!source) return null;
    const rows = await db
      .select({ ...mangaCardColumns, categoryName: categoriesTable.name })
      .from(mangaTable)
      .leftJoin(authorsTable, eq(authorsTable.id, mangaTable.authorId))
      .leftJoin(categoriesTable, eq(categoriesTable.id, mangaTable.categoryId))
      .where(
        and(
          eq(mangaTable.isHidden, false),
          sql`${mangaTable.id} <> ${id}`,
          sql`(
      ${source.authorId ? eq(mangaTable.authorId, source.authorId) : source.authorName ? eq(mangaTable.authorName, source.authorName) : sql`false`}
      OR EXISTS (SELECT 1 FROM public.manga_tags candidate INNER JOIN public.manga_tags source_tag ON source_tag.tag_id=candidate.tag_id WHERE candidate.manga_id=${mangaTable.id} AND source_tag.manga_id=${id})
    )`,
        ),
      )
      .orderBy(desc(mangaTable.createdAt), desc(mangaTable.id))
      .limit(4);
    return rows.map(withCategoryName);
  },
  ["related-manga-v1"],
  { revalidate: 300, tags: ["manga-list"] },
);

export const getMangasByCategoryName = unstable_cache(
  async (categoryName: string, page = 1) => {
    const rows = await db
      .select({
        ...mangaCardColumns,
        categoryName: categoriesTable.name,
      })
      .from(mangaTable)
      .leftJoin(authorsTable, eq(authorsTable.id, mangaTable.authorId))
      .innerJoin(categoriesTable, eq(categoriesTable.id, mangaTable.categoryId))
      .where(
        and(
          eq(categoriesTable.name, categoryName),
          eq(mangaTable.isHidden, false),
        ),
      )
      .orderBy(desc(mangaTable.createdAt), desc(mangaTable.id))
      .offset((Math.min(Math.max(page, 1), 10000) - 1) * 12)
      .limit(13);

    if (!rows.length) {
      const [category] = await db
        .select({ name: categoriesTable.name })
        .from(categoriesTable)
        .where(eq(categoriesTable.name, categoryName))
        .limit(1);

      return category
        ? { name: category.name, mangas: [], hasMore: false }
        : null;
    }

    return {
      name: rows[0].categoryName,
      mangas: rows.slice(0, 12).map(withCategoryName),
      hasMore: rows.length > 12,
    };
  },
  ["manga-list-by-category"],
  { revalidate: 3600, tags: ["manga-list"] },
);

export const getMangasByTagName = unstable_cache(
  async (tagName: string, page = 1) => {
    const rows = await db
      .select({
        ...mangaCardColumns,
        categoryName: categoriesTable.name,
      })
      .from(mangaTable)
      .leftJoin(authorsTable, eq(authorsTable.id, mangaTable.authorId))
      .innerJoin(mangaTagsTable, eq(mangaTagsTable.mangaId, mangaTable.id))
      .innerJoin(tagsTable, eq(tagsTable.id, mangaTagsTable.tagId))
      .leftJoin(categoriesTable, eq(categoriesTable.id, mangaTable.categoryId))
      .where(and(eq(tagsTable.name, tagName), eq(mangaTable.isHidden, false)))
      .orderBy(desc(mangaTable.createdAt), desc(mangaTable.id))
      .offset((Math.min(Math.max(page, 1), 10000) - 1) * 12)
      .limit(13);

    if (!rows.length) {
      const [tag] = await db
        .select({ name: tagsTable.name })
        .from(tagsTable)
        .where(eq(tagsTable.name, tagName))
        .limit(1);

      return tag ? { name: tag.name, mangas: [], hasMore: false } : null;
    }

    return {
      name: tagName,
      mangas: rows.slice(0, 12).map(withCategoryName),
      hasMore: rows.length > 12,
    };
  },
  ["manga-list-by-tag-v2"],
  { revalidate: 3600, tags: ["manga-list"] },
);

const getCachedMangasWithPagination = unstable_cache(
  async (
    page: number,
    pageSize: number,
    search?: string,
    categoryId?: string,
    tagNames?: string[],
    sort?: string,
    excludeTagIds?: string[],
    author?: string,
  ) => {
    const offset = (page - 1) * pageSize;
    const conditions = [eq(mangaTable.isHidden, false)];

    if (author) {
      conditions.push(
        sql`(lower(${mangaTable.authorName}) = lower(${author.trim()}) OR EXISTS (
          SELECT 1 FROM ${authorsTable}
          WHERE ${authorsTable.id} = ${mangaTable.authorId}
          AND lower(${authorsTable.name}) = lower(${author.trim()})
        ) OR EXISTS (
          SELECT 1 FROM public.manga_contributors mc
          INNER JOIN public.authors ca ON ca.id = mc.author_id
          WHERE mc.manga_id = "manga"."id"
            AND lower(ca.name) = lower(${author.trim()})
        ))`,
      );
    }

    if (search) {
      conditions.push(
        sql`(${mangaTable.title} ILIKE ${literalSearchPattern(search)} OR ${mangaTable.authorName} ILIKE ${literalSearchPattern(search)} OR ${authorsTable.name} ILIKE ${literalSearchPattern(search)} OR EXISTS (
          SELECT 1 FROM public.manga_contributors mc
          INNER JOIN public.authors ca ON ca.id = mc.author_id
          WHERE mc.manga_id = "manga"."id"
            AND ca.name ILIKE ${literalSearchPattern(search)}
        ))`,
      );
    }
    if (categoryId && categoryId !== "all") {
      conditions.push(eq(mangaTable.categoryId, categoryId));
    }

    let orderByClause = desc(mangaTable.createdAt);
    if (sort === "updated") orderByClause = desc(mangaTable.updatedAt);
    if (sort === "az") orderByClause = asc(mangaTable.title);

    const matchingMangaIds = tagNames?.length
      ? db.select({ id: mangaTagsTable.mangaId })
          .from(mangaTagsTable)
          .innerJoin(tagsTable, eq(tagsTable.id, mangaTagsTable.tagId))
          .where(inArray(tagsTable.name, tagNames))
      : undefined;
    if (matchingMangaIds) conditions.push(inArray(mangaTable.id, matchingMangaIds));

    if (excludeTagIds?.length) {
      conditions.push(notExists(
        db.select({ id: mangaTagsTable.mangaId })
          .from(mangaTagsTable)
          .where(and(eq(mangaTagsTable.mangaId, mangaTable.id), inArray(mangaTagsTable.tagId, excludeTagIds))),
      ));
    }

    const rows = await db
      .select({
        ...mangaCardColumns,
        category: { id: categoriesTable.id, name: categoriesTable.name },
      })
      .from(mangaTable)
      .leftJoin(authorsTable, eq(authorsTable.id, mangaTable.authorId))
      .leftJoin(categoriesTable, eq(categoriesTable.id, mangaTable.categoryId))
      .where(and(...conditions))
      .orderBy(orderByClause, desc(mangaTable.id))
      .offset(offset)
      .limit(pageSize + 1);

    const hasMore = rows.length > pageSize;
    // Preserve the legacy zero total on any page when the requested tags have no manga.
    if (offset > 0 && !rows.length && matchingMangaIds && !(await matchingMangaIds.limit(1)).length) {
      return { mangas: [], total: 0, page, totalPages: 0, hasMore: false };
    }
    const mangas = rows.slice(0, pageSize);
    const total = offset + mangas.length + (hasMore ? 1 : 0);

    return {
      mangas,
      total,
      page,
      totalPages: Math.ceil(total / pageSize),
      hasMore,
    };
  },
  ["manga-list-v4"],
  { revalidate: 300, tags: ["manga-list"] },
);

/** Normalize before the cache boundary so equivalent filters share one key. */
export function getMangasWithPagination(
  page: number,
  pageSize: number,
  search?: string,
  categoryId?: string,
  tagNames?: string[],
  sort?: string,
  excludeTagIds?: string[],
  author?: string,
) {
  const query = normalizeMangaQuery({
    page,
    pageSize,
    search,
    categoryId,
    tagNames,
    sort,
    excludeTagIds,
    author,
  });
  return getCachedMangasWithPagination(
    query.page,
    query.pageSize,
    query.search,
    query.categoryId,
    query.tagNames,
    query.sort,
    query.excludeTagIds,
    query.author,
  );
}
