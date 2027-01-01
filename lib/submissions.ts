import { z } from "zod";
import {
  authorProposalSchema,
  generateMangaSlug,
  mangaSlug,
  submissionDailyLimit,
  submissionPageLimit,
} from "./submission-input";
import { db } from "@/db";
import { manga, mangaSubmissions, mangaSubmissionTags, userSubmissionLimits } from "@/db/schema";
import { and, eq, gte, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";

export const submissionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: mangaSlug.optional(),
  description: z.string().max(5000).optional(),
  coverImage: z.string().url(),
  pages: z.array(z.string().url()).min(1).max(submissionPageLimit),
  categoryId: z.string().uuid().nullable().optional(),
  authorId: z.string().uuid().nullable().optional(),
  tagIds: z
    .array(z.string().uuid())
    .max(100)
    .transform((ids) => [...new Set(ids)])
    .optional(),
  authorProposal: authorProposalSchema.nullish(),
  status: z.enum(["PENDING"]).default("PENDING"),
});
export class SubmissionQuotaError extends Error {}
/** Midnight Asia/Bangkok, irrespective of the server timezone. */
export function submissionDayStart(now = new Date()): string {
  const shifted = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return new Date(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) -
      7 * 60 * 60 * 1000
  ).toISOString();
}
export class SubmissionConflictError extends Error {}

export async function remainingSubmissions(userId: string) {
  const [quota] = await db
    .select({ count: userSubmissionLimits.submissionCount })
    .from(userSubmissionLimits)
    .where(
      and(
        eq(userSubmissionLimits.userId, userId),
        gte(userSubmissionLimits.windowStart, submissionDayStart())
      )
    );
  return Math.max(0, submissionDailyLimit - (quota?.count ?? 0));
}

export async function findSubmittedRequest(
  userId: string,
  requestId: string,
  executor: Pick<typeof db, "select"> = db
) {
  const [row] = await executor
    .select({ id: mangaSubmissions.id })
    .from(mangaSubmissions)
    .where(and(eq(mangaSubmissions.id, requestId), eq(mangaSubmissions.userId, userId)));
  return row;
}

export async function createSubmission(
  userId: string,
  data: z.output<typeof submissionSchema>,
  requestId?: string
) {
  return db.transaction(async (tx) => {
    const now = new Date().toISOString(),
      dayStart = submissionDayStart(new Date(now));
    let slug = data.slug || generateMangaSlug(data.title) || randomUUID();
    const [existing] = await tx
      .select({ id: manga.id })
      .from(manga)
      .where(eq(manga.slug, slug))
      .limit(1);
    if (existing) slug = `${slug.slice(0, 163).replace(/-$/, "")}-${randomUUID()}`;
    const { tagIds, pages, authorProposal, ...values } = data;
    const extraMetadata = authorProposal ? JSON.stringify({ authorProposal }) : null;
    const [submission] = await tx
      .insert(mangaSubmissions)
      .values({
        ...values,
        id: requestId,
        userId,
        slug,
        extraMetadata,
        pages: JSON.stringify(pages),
      })
      .onConflictDoNothing({ target: mangaSubmissions.id })
      .returning();
    // The unique insert serializes concurrent retries. A quota failure rolls it back.
    if (!submission) {
      const existing = requestId && (await findSubmittedRequest(userId, requestId, tx));
      if (existing) return existing;
      throw new SubmissionConflictError();
    }

    // The unique user conflict locks this row; tag failures roll back the quota.
    const [quota] = await tx
      .insert(userSubmissionLimits)
      .values({ userId, submissionCount: 1, windowStart: dayStart, lastSubmitAt: now })
      .onConflictDoUpdate({
        target: userSubmissionLimits.userId,
        set: {
          submissionCount: sql`CASE WHEN ${userSubmissionLimits.windowStart} < ${dayStart}::timestamptz THEN 1 ELSE ${userSubmissionLimits.submissionCount} + 1 END`,
          windowStart: dayStart,
          lastSubmitAt: now,
        },
        setWhere: sql`${userSubmissionLimits.windowStart} < ${dayStart}::timestamptz OR ${userSubmissionLimits.submissionCount} < ${submissionDailyLimit}`,
      })
      .returning({ id: userSubmissionLimits.id });
    if (!quota)
      throw new SubmissionQuotaError("ใช้โควตาฝากลงวันนี้ครบแล้ว กรุณาลองใหม่หลังเที่ยงคืนตามเวลาไทย");
    if (tagIds?.length)
      await tx
        .insert(mangaSubmissionTags)
        .values(tagIds.map((tagId) => ({ submissionId: submission.id, tagId })));
    return submission;
  });
}

// Match the exact database timestamp, including microseconds lost in JS Date.
export const submissionRevision = sql<string>`(extract(epoch from ${mangaSubmissions.updatedAt}) * 1000000)::bigint::text`;
export const nextSubmissionTime = sql`greatest(clock_timestamp(), ${mangaSubmissions.updatedAt} + interval '1 microsecond')`;
export const reviewVersion = z.string().regex(/^[0-9]{1,20}$/);
export const staleReview = "รายการนี้เปลี่ยนไปแล้ว กรุณาโหลดใหม่และตรวจสอบอีกครั้ง";
export const memberColumns = {
  id: true,
  title: true,
  slug: true,
  description: true,
  coverImage: true,
  pages: true,
  authorId: true,
  categoryId: true,
  status: true,
  rejectionReason: true,
  approvedMangaId: true,
  submittedAt: true,
  updatedAt: true,
  extraMetadata: true,
} as const;
