import { afterAll, beforeEach, expect, mock, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as tables from "@/db/schema";
import * as relations from "@/db/relations";

const pg = new PGlite();
const db = drizzle(pg, { schema: { ...tables, ...relations } });
let role = "user";
mock.module("@/db", () => ({ db }));
mock.module("@/lib/auth", () => ({
  auth: { api: { getSession: async () => ({ user: { id: role, role } }) } },
}));
mock.module("next/headers", () => ({ headers: async () => new Headers() }));
mock.module("next/cache", () => ({ revalidatePath() {}, revalidateTag() {} }));

const create = await import("@/app/api/submissions/route");
const member = await import("@/app/api/submissions/[id]/route");
const detail = await import("@/app/api/admin/submissions/[id]/route");
const approve = await import("@/app/api/admin/submissions/[id]/approve/route");
const reject = await import("@/app/api/admin/submissions/[id]/reject/route");

await pg.exec(`
CREATE TABLE profiles(id text primary key, name text, username text, email text, image text, created_at timestamptz default now());
INSERT INTO profiles(id,name,username) VALUES ('user','นักแปล','reader');
CREATE TABLE categories(id uuid primary key,name text);
CREATE TABLE tags(id uuid primary key,name text);
CREATE TABLE authors(id uuid primary key default gen_random_uuid(), name text unique, profile_url text, social_links text, created_at timestamptz, updated_at timestamptz);
CREATE TABLE manga(id uuid primary key default gen_random_uuid(), title text unique, slug text unique, description text, cover_image text, cover_width integer, cover_height integer, pages jsonb, author_id uuid references authors(id), author_name text, category_id uuid, extra_metadata text, is_hidden boolean, created_at timestamptz, updated_at timestamptz, publication_date_set boolean, scheduled_publish_at timestamptz, publication_time_zone text, view_count bigint, rating_sum bigint, rating_count bigint, average_rating float, fts tsvector);
CREATE TABLE manga_tags(manga_id uuid references manga(id), tag_id uuid references tags(id));
CREATE TABLE user_submission_limits(id uuid primary key default gen_random_uuid(),user_id text unique, submission_count int,window_start timestamptz,last_submit_at timestamptz);
CREATE TABLE manga_submissions(id uuid primary key default gen_random_uuid(), user_id text references profiles(id), title text, slug text, description text, cover_image text, pages text, category_id uuid, author_id uuid references authors(id), extra_metadata text, status text default 'PENDING', submitted_at timestamptz default now(), updated_at timestamptz default now(), reviewed_at timestamptz, reviewed_by text, review_note text, rejection_reason text, approved_manga_id uuid references manga(id) on delete set null);
CREATE TABLE manga_submission_tags(id uuid primary key default gen_random_uuid(),submission_id uuid references manga_submissions(id),tag_id uuid references tags(id));
`);
beforeEach(async () => {
  await pg.exec("TRUNCATE manga, manga_submissions, authors, user_submission_limits, tags CASCADE");
});
afterAll(() => pg.close());

const input = {
  title: "Story",
  slug: "story",
  coverImage: "https://example.org/cover",
  pages: ["https://example.org/a"],
  status: "PENDING",
};
type Handler = (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>;
async function call(handler: Handler, id = "", body?: unknown) {
  role = [detail.GET, detail.PUT, approve.POST, reject.POST].some((route) => route === handler)
    ? "admin"
    : "user";
  const method =
    handler === member.DELETE
      ? "DELETE"
      : handler === member.PUT || handler === detail.PUT
        ? "PUT"
        : body
          ? "POST"
          : "GET";
  const response = await handler(
    new Request("http://localhost/?paged=true", { method, body: JSON.stringify(body) }),
    { params: Promise.resolve({ id }) }
  );
  return { status: response.status, data: await response.json() };
}
async function submit(fields = {}) {
  const result = await call(create.POST, "", { ...input, ...fields });
  expect(result.status).toBe(200);
  return result.data.submissionId as string;
}
async function revision(id: string) {
  const result = await call(detail.GET, id);
  expect(result.status).toBe(200);
  return result.data.revision;
}

test("decisions and edits must refer to the reviewed revision", async () => {
  const id = await submit();
  const expectedRevision = await revision(id);
  expect((await call(member.PUT, id, { ...input, pages: ["https://example.org/b"] })).status).toBe(
    200
  );
  expect((await call(approve.POST, id, { expectedRevision })).status).toBe(409);
  expect((await call(reject.POST, id, { expectedRevision, rejectionReason: "old" })).status).toBe(
    409
  );
  expect((await call(detail.PUT, id, { expectedRevision, title: "old" })).status).toBe(409);
  expect((await call(approve.POST, id, {})).status).toBe(400);
  expect((await call(approve.POST, id, { expectedRevision: await revision(id) })).status).toBe(200);
  expect((await call(approve.POST, id, { expectedRevision: await revision(id) })).status).toBe(409);
});
test("rejected submissions require resubmission and only expose the public reason", async () => {
  const id = await submit();
  expect(
    (
      await call(reject.POST, id, {
        expectedRevision: await revision(id),
        rejectionReason: "fix",
        reviewNote: "private",
      })
    ).status
  ).toBe(200);
  const result = await call(member.GET, id);
  expect(result.data.rejectionReason).toBe("fix");
  expect(result.data).not.toHaveProperty("reviewNote");
  expect(result.data).not.toHaveProperty("reviewedBy");
  expect((await call(approve.POST, id, { expectedRevision: await revision(id) })).status).toBe(409);
  const updated = await call(member.PUT, id, input);
  expect(updated.data.submission).not.toHaveProperty("reviewNote");
  expect(updated.data.submission).toMatchObject({ status: "PENDING", rejectionReason: null });
});

const authors = await import("@/app/api/authors/route");
test("proposed author and credits wait for approval and cannot be created directly by members", async () => {
  const authorProposal = {
    name: "Artist",
    credits: [{ label: "Site", url: "https://example.org", icon: "" }],
  };
  const id = await submit({ authorProposal });
  expect((await call(detail.GET, id)).data.authorProposal).toEqual(authorProposal);
  expect((await call(authors.GET)).data).toEqual([]);
  expect((await call(authors.POST, "", { name: "direct" })).status).toBe(403);
  expect((await call(approve.POST, id, { expectedRevision: await revision(id) })).status).toBe(200);
  const published = (await call(authors.GET)).data;
  expect(published).toHaveLength(1);
  expect(JSON.parse(published[0].socialLinks)).toEqual(authorProposal.credits);
  expect((await call(detail.GET, id)).data.author.name).toBe("Artist");
});
test("owner can change author and Thai slug, admin can edit without category and search display name", async () => {
  const id = await submit();
  const authorId = crypto.randomUUID();
  await pg.query("INSERT INTO authors(id,name) VALUES ($1,'B')", [authorId]);
  const changed = await call(member.PUT, id, { ...input, slug: "ชุด-ใหม่", authorId });
  expect(changed.data.submission).toMatchObject({ slug: "ชุด-ใหม่", authorId });
  expect(
    (
      await call(detail.PUT, id, {
        categoryId: "",
        title: "Updated",
        expectedRevision: await revision(id),
      })
    ).status
  ).toBe(200);
  const result = await call(detail.GET, id);
  expect(result.data).toMatchObject({ title: "Updated", categoryId: null, author: { name: "B" } });
  const { readAdminSubmissions } = await import("@/lib/admin-submissions");
  expect(
    (await readAdminSubmissions({ page: 1, limit: 10, status: "ALL", search: "นักแปล" })).total
  ).toBe(1);
  const { mangaInputSchema } = await import("@/lib/manga-input");
  expect(mangaInputSchema.safeParse({ ...input, slug: "ชุด-ใหม่", selectedTags: [] }).success).toBe(
    true
  );
});

test("retries of one submission consume one slot, even at the limit", async () => {
  const requestId = crypto.randomUUID();
  const first = await submit({ requestId });
  expect(await submit({ requestId })).toBe(first);
  expect((await call(create.GET)).data.remaining).toBe(4);
  for (let i = 0; i < 4; i++) await submit({ title: "story " + i });
  expect((await call(create.GET)).data.remaining).toBe(0);
  expect(await submit({ requestId })).toBe(first);
  expect((await call(create.POST, "", input)).status).toBe(429);
  expect(
    (await call(create.POST, "", { ...input, pages: Array(151).fill(input.pages[0]) })).status
  ).toBe(400);
});

const mine = await import("@/app/api/user/submissions/route");
test("member links track publication, duplicate slugs and later admin edits", async () => {
  const a = await submit(),
    b = await submit({ title: "Second" });
  const first = await call(approve.POST, a, {
    expectedRevision: await revision(a),
    publishImmediately: true,
  });
  const second = await call(approve.POST, b, {
    expectedRevision: await revision(b),
    publishImmediately: false,
  });
  expect(first.status).toBe(200);
  expect(second.status).toBe(200);
  async function links() {
    const result = await call(mine.GET);
    expect(result.status).toBe(200);
    return Object.fromEntries(
      result.data.items.map((s: { id: string; publishedSlug: string | null }) => [
        s.id,
        s.publishedSlug,
      ])
    );
  }
  expect(await links()).toEqual({ [a]: "story", [b]: null });
  await pg.query("UPDATE manga SET is_hidden=false WHERE id=$1", [second.data.mangaId]);
  expect((await links())[b]).toMatch(/^story-[a-f0-9-]+$/);
  await pg.query("UPDATE manga SET slug='changed' WHERE id=$1", [second.data.mangaId]);
  expect((await links())[b]).toBe("changed");
});

test("starting a review blocks edits and deletion until the admin releases the work", async () => {
  const id = await submit();
  const change = async (status: string) =>
    call(detail.PUT, id, { status, expectedRevision: await revision(id) });
  expect((await change("UNDER_REVIEW")).status).toBe(200);
  expect((await call(member.PUT, id, input)).status).toBe(409);
  expect((await call(member.DELETE, id)).status).toBe(409);
  expect((await change("PENDING")).status).toBe(200);
  expect((await call(member.DELETE, id)).status).toBe(200);
  expect((await call(member.GET, id)).status).toBe(404);
});

test("two simultaneous deliveries of the same request create a single item", async () => {
  const requestId = crypto.randomUUID();
  const [one, two] = await Promise.all([submit({ requestId }), submit({ requestId })]);
  expect(one).toBe(two);
  expect((await call(create.GET)).data.remaining).toBe(4);
  expect((await call(mine.GET)).data.items).toHaveLength(1);
});
