import { z } from "zod";

export const mangaSlug = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(
    /^[a-z0-9\u0E01-\u0E3A\u0E40-\u0E4E\u0E50-\u0E59]+(?:-[a-z0-9\u0E01-\u0E3A\u0E40-\u0E4E\u0E50-\u0E59]+)*$/,
    "ใช้ภาษาไทย ภาษาอังกฤษตัวเล็ก ตัวเลข และขีดกลาง"
  );

export function generateMangaSlug(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\u0E01-\u0E3A\u0E40-\u0E4E\u0E50-\u0E59]+/g, "-")
    .replace(/^-/, "")
    .slice(0, 200)
    .replace(/-$/, "");
}

const webUrl = z.url({ protocol: /^https?$/ }).max(2048);
export const authorProposalSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    credits: z
      .array(
        z.object({
          url: webUrl,
          label: z.string().trim().max(300),
          icon: z.union([webUrl, z.literal("")]),
        })
      )
      .max(20),
  })
  .refine((value) => JSON.stringify(value).length <= 10000);
export type AuthorProposal = z.infer<typeof authorProposalSchema>;

export function readAuthorProposal(metadata: string | null) {
  if (!metadata) return null;
  try {
    return authorProposalSchema.safeParse(JSON.parse(metadata)?.authorProposal).data ?? null;
  } catch {
    return null;
  }
}

export const submissionPageLimit = 150;
export const submissionDailyLimit = 5;
