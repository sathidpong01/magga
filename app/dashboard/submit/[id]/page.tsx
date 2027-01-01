import type { Metadata } from "next";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import MangaForm from "@/app/components/forms/MangaForm";
import { db } from "@/db";
import { mangaSubmissions as submissionsTable } from "@/db/schema";
import { requireSubmissionPage } from "@/lib/auth-helpers";
import { readAuthorProposal } from "@/lib/submission-input";
import { memberColumns } from "@/lib/submissions";
import { extractMangaPageUrls } from "@/lib/manga-pages";

export const metadata: Metadata = {
  title: "แก้ไขรายการฝากลง - MAGGA",
  description: "แก้ไขข้อมูลและภาพของรายการฝากลงบน MAGGA",
  openGraph: { title: "แก้ไขรายการฝากลง - MAGGA", description: "แก้ไขข้อมูลและภาพของรายการฝากลงบน MAGGA" },
  twitter: { title: "แก้ไขรายการฝากลง - MAGGA", description: "แก้ไขข้อมูลและภาพของรายการฝากลงบน MAGGA" },
};

export default async function EditSubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireSubmissionPage("/dashboard/submit/" + id);
  if (!z.uuid().safeParse(id).success) notFound();

  const submission = await db.query.mangaSubmissions.findFirst({
    where: and(
      eq(submissionsTable.id, id),
      eq(submissionsTable.userId, session.user.id)
    ),
    columns: memberColumns,
    with: {
      author: true,
      category: true,
      mangaSubmissionTags: {
        with: {
          tag: true,
        },
      },
    },
  });

  if (
    !submission ||
    (submission.status !== "PENDING" && submission.status !== "REJECTED")
  ) {
    notFound();
  }

  const submissionForForm = {
    id: submission.id,
    title: submission.title,
    slug: submission.slug ?? "",
    description: submission.description,
    coverImage: submission.coverImage,
    categoryId: submission.categoryId,
    author: submission.author,
    authorProposal: readAuthorProposal(submission.extraMetadata),
    pages: extractMangaPageUrls(JSON.parse(submission.pages)),
    tags: submission.mangaSubmissionTags.map((item) => item.tag),
  };

  return <MangaForm manga={submissionForForm} mode="submission" />;
}
