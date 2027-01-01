import type { Metadata } from "next";
import { requireSubmissionPage } from "@/lib/auth-helpers";
import MangaForm from "@/app/components/forms/MangaForm";


export const metadata: Metadata = {
  title: "ฝากลงมังงะ - MAGGA",
  description: "ส่งผลงานแปลของคุณให้ผู้ดูแล MAGGA ตรวจสอบก่อนเผยแพร่",
  openGraph: { title: "ฝากลงมังงะ - MAGGA", description: "ส่งผลงานแปลของคุณให้ผู้ดูแล MAGGA ตรวจสอบก่อนเผยแพร่" },
  twitter: { title: "ฝากลงมังงะ - MAGGA", description: "ส่งผลงานแปลของคุณให้ผู้ดูแล MAGGA ตรวจสอบก่อนเผยแพร่" },
};

export default async function SubmitPage() {
  await requireSubmissionPage("/dashboard/submit");
  return <MangaForm mode="submission" />;
}
