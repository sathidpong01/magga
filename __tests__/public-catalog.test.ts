import { afterAll, beforeEach, describe, expect, it, mock } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { NextRequest } from "next/server";
import * as schema from "@/db/schema";
import * as relations from "@/db/relations";

// Disposable, in-memory SQL only. Do not import the application DB or env files.
const client = new PGlite();
const queryParameters: unknown[][] = [];
const database = drizzle(client, {
  schema: { ...schema, ...relations },
  logger: { logQuery: (_query, params) => { queryParameters.push(params); } },
});
const entries = new Map<string, { value: unknown; tags: string[] }>();
const refreshedPaths: string[] = [];
let failTagRefresh = false;
mock.module("server-only", () => ({}));
mock.module("@/db", () => ({ db: database }));
mock.module("next/cache", () => ({
  unstable_cache: (fn: (...args: any[]) => Promise<unknown>, keys: string[], options: { tags?: string[] }) => async (...args: any[]) => {
    const key = JSON.stringify([keys, args]);
    if (entries.has(key)) return entries.get(key)!.value;
    const value = await fn(...args);
    entries.set(key, { value, tags: options.tags ?? [] });
    return value;
  },
  revalidateTag: (tag: string, options: { expire: number }) => {
    expect(options).toEqual({ expire: 0 });
    if (failTagRefresh && tag === "manga-list") throw new Error("synthetic cache outage");
    for (const [key, entry] of entries) if (entry.tags.includes(tag)) entries.delete(key);
  },
  revalidatePath: (path: string) => { refreshedPaths.push(path); },
}));

const { getMangasWithPagination, getMangasByTagName, getMangasByCategoryName, getPublicMangaCardsByIds,getRelatedManga } = await import("@/lib/manga-list");
const { invalidateMangaContent } = await import("@/lib/manga-invalidation");
const { GET: listGET } = await import("@/app/api/manga/list/route");
const { GET: searchGET } = await import("@/app/api/search/route");
const id = (value: number) => `00000000-0000-4000-8000-${String(value).padStart(12, "0")}`;

await client.exec(`
  CREATE TABLE categories (id uuid PRIMARY KEY, name text NOT NULL);
  CREATE TABLE tags (id uuid PRIMARY KEY, name text NOT NULL);
  CREATE TABLE authors (id uuid PRIMARY KEY, name text NOT NULL, profile_url text, social_links text);
  CREATE TABLE manga (
    id uuid PRIMARY KEY, slug text NOT NULL, title text NOT NULL, description text, pages jsonb NOT NULL DEFAULT '[]',
    cover_image text NOT NULL DEFAULT 'https://example.test/cover.webp', view_count integer NOT NULL DEFAULT 0,
    average_rating real NOT NULL DEFAULT 0, category_id uuid, author_id uuid, author_name text,
    is_hidden boolean NOT NULL DEFAULT false, created_at timestamp NOT NULL DEFAULT '2026-01-01',
    updated_at timestamp NOT NULL DEFAULT '2026-01-01', fts tsvector
  );
  CREATE TABLE manga_tags (manga_id uuid NOT NULL, tag_id uuid NOT NULL);
  CREATE TABLE manga_contributors (manga_id uuid NOT NULL, author_id uuid NOT NULL);
`);

beforeEach(async () => {
  entries.clear(); refreshedPaths.length = 0; queryParameters.length = 0; failTagRefresh = false;
  await client.exec("TRUNCATE manga_tags, manga_contributors, manga, categories, tags, authors");
  await client.query("INSERT INTO categories VALUES ($1, $2)", [id(100), "100%ไทย"]);
  await client.query("INSERT INTO tags VALUES ($1, $2)", [id(200), "A,B"]);
  await client.query("INSERT INTO authors VALUES ($1, $2, NULL, NULL), ($3, $4, NULL, NULL)", [id(300), "Artist_100%", id(301), "Contributor"]);
  for (let index = 1; index <= 9; index++) {
    await client.query("INSERT INTO manga (id, slug, title, category_id, author_id, author_name, is_hidden, fts) VALUES ($1,$2,$3,$4,$5,$6,$7,to_tsvector('english',$3))", [id(index), `manga-${index}`, "same title", id(100), id(300), "stale author name", index === 9]);
    await client.query("INSERT INTO manga_tags VALUES ($1,$2)", [id(index), id(200)]);
  }
  await client.query("INSERT INTO manga_contributors VALUES ($1,$2)", [id(1), id(301)]);
});
afterAll(() => client.close());

describe("public catalog SQL and cache dependencies", () => {
  it("keeps full reader image lists out of public card responses", async () => {
    const pageUrl = "https://media.example.test/reader-page-not-a-cover.webp";
    await client.query("UPDATE manga SET pages=$1::jsonb", [JSON.stringify([pageUrl])]);
    const response = await listGET(new Request("http://localhost/api/manga/list?pageSize=24"));
    const cards = [
      ...(await response.json()).mangas,
      ...await getPublicMangaCardsByIds([id(1)]),
      ...await getRelatedManga(id(1)) ?? [],
    ];
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) expect(card).not.toHaveProperty("pages");
    expect(JSON.stringify(cards)).not.toContain(pageUrl);
  });

  it("bounds taxonomy batches and uses stable continuation without hidden works",async()=>{
    for(let i=10;i<=29;i++){
      await client.query("INSERT INTO manga(id,slug,title,category_id) VALUES($1,$2,'extra',$3)",[id(i),`extra-${i}`,id(100)]);
      await client.query("INSERT INTO manga_tags VALUES($1,$2)",[id(i),id(200)]);
    }
    for(const lookup of [()=>getMangasByCategoryName("100%ไทย",1),()=>getMangasByTagName("A,B",1)]){
      const first=await lookup();expect(first?.mangas).toHaveLength(12);expect(first?.hasMore).toBe(true);
    }
    const first=await getMangasByCategoryName("100%ไทย",1);const second=await getMangasByCategoryName("100%ไทย",2);
    expect(new Set([...first!.mangas,...second!.mangas].map(item=>item.id)).size).toBe(24);
  });
  it("withdraws restored and related public cards after invalidation",async()=>{
    expect((await getPublicMangaCardsByIds([id(1),id(9)])).map(item=>item.id)).toEqual([id(1)]);
    expect(await getRelatedManga(id(9))).toBeNull();
    expect((await getRelatedManga(id(1)))!.length).toBeLessThanOrEqual(4);
    await client.query("UPDATE manga SET is_hidden=true WHERE id=$1",[id(1)]);
    invalidateMangaContent();
    expect(await getPublicMangaCardsByIds([id(1)])).toEqual([]);
    expect(await getRelatedManga(id(1))).toBeNull();
  });
  it("has stable ordering across equal timestamps, with a consistent raw dataset on every page", async () => {
    const first = await getMangasWithPagination(1, 3);
    const second = await getMangasWithPagination(2, 3);
    const third = await getMangasWithPagination(3, 3);
    const rows = [...first.mangas, ...second.mangas, ...third.mangas];
    expect(rows.map((manga) => manga.id)).toEqual([8, 7, 6, 5, 4, 3, 2, 1].map(id));
    expect(third.hasMore).toBe(false);
    expect(rows.every((manga) => manga.authorName === "Artist_100%")).toBe(true);
  });

  it("preserves comma tag names and ignores client exclude filters so page two cannot skip public rows", async () => {
    const response = await listGET(new Request(`http://localhost/api/manga/list?page=2&pageSize=3&tags=A%2CB&excludeTagIds=${id(200)}`));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect((await response.json()).mangas.map((manga: { id: string }) => manga.id)).toEqual([5, 4, 3].map(id));
  });

  it("keeps query parameters and round trips bounded as the number of tag matches grows", async () => {
    for (const size of [32, 1024, 4096]) {
      await client.query(`
        INSERT INTO manga (id, slug, title, category_id)
        SELECT md5('catalog-' || i)::uuid, 'catalog-' || i, 'same title', $1
        FROM generate_series(1, $2::int) i ON CONFLICT (id) DO NOTHING
      `, [id(100), size]);
      await client.query(`
        DELETE FROM manga_tags WHERE manga_id IN (SELECT id FROM manga WHERE slug LIKE 'catalog-%')
      `);
      await client.query(`INSERT INTO manga_tags SELECT id, $1 FROM manga WHERE slug LIKE 'catalog-%'`, [id(200)]);
      entries.clear();
      queryParameters.length = 0;
      const result = await getMangasWithPagination(1, 12, undefined, undefined, ["A,B"]);
      expect(result.mangas).toHaveLength(12);
      expect(result.hasMore).toBe(true);
      expect(queryParameters).toHaveLength(1);
      expect(queryParameters[0]).toHaveLength(3);
      for (const card of result.mangas) expect(card.tags).toEqual([{ id: id(200), name: "A,B" }]);
    }
  });

  it("matches a set model across tag combinations and pages, including empty legacy totals", async () => {
    const tagNames = ["A,B", "ไทย", "Unused", "missing"];
    await client.query("INSERT INTO tags VALUES ($1, $2), ($3, $4)", [id(201), tagNames[1], id(202), tagNames[2]]);
    await client.query("DELETE FROM manga_tags WHERE manga_id IN ($1, $2)", [id(2), id(3)]);
    await client.query("INSERT INTO manga_tags VALUES ($1,$4),($2,$4),($3,$4)", [id(1), id(2), id(9), id(201)]);
    const works = Array.from({ length: 9 }, (_, index) => {
      const work = 9 - index;
      const tags = [2, 3].includes(work) ? [] : [tagNames[0]];
      if ([1, 2, 9].includes(work)) tags.push(tagNames[1]);
      return { id: id(work), hidden: work === 9, tags };
    });

    for (let mask = 0; mask < 2 ** tagNames.length; mask++) {
      const include = tagNames.filter((_, index) => (mask & (1 << index)) !== 0);
      for (const exclude of [[], [id(201)], [id(200), id(201)], [id(202)]]) {
        const matches = (tags: string[]) => include.length === 0 || tags.some(tag => include.includes(tag));
        const hasAnyAssociation = works.some(work => matches(work.tags));
        const visible = works.filter(work => !work.hidden && matches(work.tags) &&
          !work.tags.some(tag => exclude.includes(id(200 + tagNames.indexOf(tag)))));
        const pageSize = 3;
        for (const page of [1, 2, 4]) {
          const offset = (page - 1) * pageSize;
          const result = await getMangasWithPagination(page, pageSize, undefined, undefined, include, "added", exclude);
          const expected = visible.slice(offset, offset + pageSize);
          const hasMore = visible.length > offset + pageSize;
          const total = hasAnyAssociation ? offset + expected.length + Number(hasMore) : 0;
          expect(result.mangas.map(manga => manga.id)).toEqual(expected.map(work => work.id));
          expect(result).toMatchObject({ page, hasMore, total, totalPages: Math.ceil(total / pageSize) });
          for (const manga of result.mangas) expect(manga.category).toEqual({ id: id(100), name: "100%ไทย" });
        }
      }
    }
  });

  it("rejects invalid UUID filters and unsupported sorts rather than issuing a database error", async () => {
    for (const query of ["categoryId=invalid", "sort=random", `tags=${"x".repeat(101)}`]) {
      expect((await listGET(new Request(`http://localhost/api/manga/list?${query}`))).status).toBe(400);
    }
  });

  it("matches a linked author, contributor and literal wildcard punctuation", async () => {
    expect((await getMangasWithPagination(1, 12, undefined, undefined, undefined, undefined, undefined, "Artist_100%")).mangas).toHaveLength(8);
    expect((await getMangasWithPagination(1, 12, "Artist_100%")).mangas).toHaveLength(8);
    expect((await getMangasWithPagination(1, 12, "Artist_100_" )).mangas).toHaveLength(0);
    expect((await getMangasWithPagination(1, 12, "Contributor")).mangas.map((manga) => manga.id)).toEqual([id(1)]);
  });

  it("does not broaden an unknown category to the complete catalog", async () => {
    expect((await getMangasWithPagination(1, 12, undefined, "not-a-uuid")).mangas).toHaveLength(0);
  });

  it("expires warmed list, search and taxonomy data immediately when content is withdrawn", async () => {
    const list = await getMangasWithPagination(1, 12);
    await getMangasByCategoryName("100%ไทย");
    await getMangasByTagName("A,B");
    expect((await (await searchGET(new NextRequest("http://localhost/api/search?q=Contributor"))).json())).toHaveLength(1);
    await client.query("UPDATE manga SET is_hidden = true WHERE id=$1", [id(1)]);
    expect(list.mangas).toHaveLength(8);
    expect(invalidateMangaContent(["manga-1"])).toBe(true);
    expect((await getMangasWithPagination(1, 12)).mangas).toHaveLength(7);
    expect((await getMangasByCategoryName("100%ไทย"))?.mangas).toHaveLength(7);
    expect((await getMangasByTagName("A,B"))?.mangas).toHaveLength(7);
    expect(await (await searchGET(new NextRequest("http://localhost/api/search?q=Contributor"))).json()).toEqual([]);
    expect(refreshedPaths).toContain("/tag/[tagName]");
    expect(refreshedPaths).toContain("/category/[categoryName]");
    expect(refreshedPaths).toContain("/[mangaId]");
    expect(refreshedPaths).toContain("/sitemap.xml");
  });

  it("invalidates a cached negative taxonomy lookup after creation or rename", async () => {
    expect(await getMangasByTagName("new%ไทย")).toBeNull();
    await client.query("UPDATE tags SET name=$1 WHERE id=$2", ["new%ไทย", id(200)]);
    invalidateMangaContent();
    expect((await getMangasByTagName("new%ไทย"))?.mangas).toHaveLength(8);
    expect(await getMangasByTagName("A,B")).toBeNull();
  });

  it("returns author-only suggestions without a category or invented tags field", async () => {
    await client.query("UPDATE manga SET category_id = NULL WHERE id=$1", [id(1)]);
    const response = await searchGET(new NextRequest("http://localhost/api/search?q=Contributor"));
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const results = await response.json();
    expect(results).toHaveLength(1);
    expect(results[0].category).toBe("");
    expect(results[0].authorName).toBe("Artist_100%");
  });

  it("keeps invalidating remaining dependencies and reports a cache refresh outage", () => {
    failTagRefresh = true;
    expect(invalidateMangaContent()).toBe(false);
    expect(refreshedPaths).toContain("/sitemap.xml");
  });
});
