"use client";

import SubmissionsLoading from "./loading";

import { Suspense, useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession, isUserBanned } from "@/lib/auth-client";
import { useToast } from "@/app/contexts/ToastContext";
import { Plus, Pencil, Trash2 } from "lucide-react";
import LinkButton from "@/app/components/ui/LinkButton";
import Image from "next/image";
import BanNoticeModal from "@/app/components/modals/BanNoticeModal";
import { maggaColors, maggaRadii } from "@/lib/design-tokens";
import { cn } from "@/lib/cn";
import {
  DashboardEmptyState,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
  dashboardGhostButtonClass,
  dashboardInsetSurfaceClass,
  dashboardSecondaryButtonClass,
} from "@/app/components/dashboard/system";
import {
  Alert,
  Divider,
  MaggaGlassButton,
  Modal,
  Spinner,
  maggaGhostBtnClass,
} from "@/app/components/ui/primitives";

type Submission = {
  id: string;
  title: string;
  publishedSlug: string | null;
  coverImage: string;
  status: string;
  submittedAt: string;
  rejectionReason: string | null;
  approvedMangaId: string | null;
};

export default function MySubmissionsPage() {
  return (
    <Suspense fallback={<SubmissionsLoading />}>
      <MySubmissionsContent />
    </Suspense>
  );
}

function MySubmissionsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const parsedPage = Number(params.get("page") ?? 1);
  const page =
    Number.isSafeInteger(parsedPage) && parsedPage > 0
      ? Math.min(parsedPage, 10000)
      : 1;
  const [hasMore, setHasMore] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const activeRequest = useRef<AbortController | null>(null);
  const { data: session, isPending: authLoading } = useSession();
  const { showError, showSuccess } = useToast();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] =
    useState<Submission | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [banModalOpen, setBanModalOpen] = useState(false);

  const banned = isUserBanned(session);

  const fetchSubmissions = useCallback(async () => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setFetchError("");
    try {
      const res = await fetch(`/api/user/submissions?paged=true&page=${page}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) throw Error("โหลดรายการฝากลงไม่ได้ กรุณาลองใหม่");
      const data = await res.json();
      if (!controller.signal.aborted) {
        setSubmissions(data.items);
        setHasMore(data.hasMore);
      }
    } catch (cause) {
      if (!controller.signal.aborted)
        setFetchError(
          cause instanceof Error ? cause.message : "โหลดรายการไม่ได้"
        );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [page]);

  useEffect(() => () => activeRequest.current?.abort(), []);

  useEffect(() => {
    if (!authLoading && !session) {
      router.push("/auth/signin?callbackUrl=/dashboard/submissions");
    } else if (!authLoading && session && banned) {
      setBanModalOpen(true);
    } else if (!authLoading && session) {
      fetchSubmissions();
    }
  }, [authLoading, session, banned, router, fetchSubmissions]);

  const handleDeleteClick = (submission: Submission) => {
    setSelectedSubmission(submission);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedSubmission) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/submissions/${selectedSubmission.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        if (page > 1 && submissions.length === 1 && !hasMore) {
          router.replace("/dashboard/submissions?page=" + (page - 1), {scroll: false});
        } else {
          await fetchSubmissions();
        }
        setDeleteDialogOpen(false);
        setSelectedSubmission(null);
        showSuccess("ลบรายการแล้ว");
      } else {
        const data = await res.json();
        showError(data.error || "ลบรายการไม่สำเร็จ กรุณาลองใหม่");
      }
    } catch (error) {
      console.error("Delete error:", error);
      showError("ลบรายการไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setIsDeleting(false);
    }
  };

  const canEdit = (status: string) =>
    status === "PENDING" || status === "REJECTED";

  const canDelete = (status: string) =>
    status === "PENDING" || status === "REJECTED";

  if (authLoading || (!authLoading && session && !banned && loading))
    return <SubmissionsLoading />;

  if (banned) {
    return (
      <>
        <DashboardPageHeader
          eyebrow="MY SUBMISSIONS"
          title="รายการฝากลงของฉัน"
          description="กำลังตรวจสอบสถานะบัญชีของคุณ"
        />
        <BanNoticeModal
          open={banModalOpen}
          redirectToHome={true}
          onClose={() => {
            setBanModalOpen(false);
            router.push("/");
          }}
        />
      </>
    );
  }

  return (
    <div data-admin-list-ready>
      <DashboardPageHeader
        eyebrow="MY SUBMISSIONS"
        title="รายการฝากลงของฉัน"
        description="ติดตามสถานะเรื่องที่ส่งเข้ามา แก้ไขรายการที่ยังไม่ผ่าน และเปิดดูเรื่องที่เผยแพร่แล้วได้จากที่เดียว"
      >
        <LinkButton
          variant="contained"
          startIcon={<Plus className="h-4 w-4" />}
          href="/dashboard/submit"
        >
          ฝากลงเรื่องใหม่
        </LinkButton>
      </DashboardPageHeader>

      {fetchError && (
        <Alert
          severity="error"
          className="mb-4"
          action={
            <button
              type="button"
              onClick={() => void fetchSubmissions()}
              className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-red-100 transition hover:bg-white/10"
            >
              ลองใหม่
            </button>
          }
        >
          {fetchError}
        </Alert>
      )}

      <div className="my-4 flex items-center gap-2">
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() =>
            router.push(`/dashboard/submissions?page=${page - 1}`, {
              scroll: false,
            })
          }
          className={cn(dashboardSecondaryButtonClass, "min-h-[40px] px-3.5")}
        >
          ก่อนหน้า
        </button>
        <span className="px-2 text-sm font-medium text-[#f4f4f5]">
          หน้า {page}
        </span>
        <button
          type="button"
          disabled={loading || !hasMore}
          onClick={() =>
            router.push(`/dashboard/submissions?page=${page + 1}`, {
              scroll: false,
            })
          }
          className={cn(dashboardSecondaryButtonClass, "min-h-[40px] px-3.5")}
        >
          ถัดไป
        </button>
      </div>

      {submissions.length === 0 && !fetchError ? (
        <DashboardEmptyState
          title="ยังไม่มีรายการฝากลง"
          description="ยังไม่ได้ส่งเรื่องไหนเข้ามาเลย ลองส่งเรื่องแรกให้ทีมงานช่วยตรวจดูได้นะ"
          action={
            <LinkButton variant="outlined" href="/dashboard/submit">
              เริ่มฝากลงเรื่องแรก
            </LinkButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {submissions.map((submission) => (
            <DashboardSurface
              key={submission.id}
              className="flex flex-col items-stretch gap-5 p-5 sm:flex-row sm:items-center md:p-6"
            >
              <div className="relative aspect-[3/4] w-[150px] shrink-0 self-center overflow-hidden sm:w-[105px]"
                style={{borderRadius:maggaRadii.card, background:maggaColors.surfaceElevated}}>
                <Image
                  src={submission.coverImage}
                  alt={submission.title}
                  fill
                  sizes="(max-width: 639px) 150px, 105px"
                  style={{ objectFit: "cover" }}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
                  <div className="min-w-0 max-w-full">
                    <h2 title={submission.title} className="min-h-7 truncate text-[1.1rem] leading-[1.75] font-bold text-[#f4f4f5]">
                      {submission.title}
                    </h2>
                    <p className="mt-1 text-[0.85rem] text-[#a1a1aa]">
                      ส่งเมื่อ{" "}
                      {new Date(submission.submittedAt).toLocaleDateString(
                        "th-TH",
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        }
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <DashboardStatusBadge status={submission.status} />

                    {canEdit(submission.status) && (
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/dashboard/submit/${submission.id}`)
                        }
                        title="แก้ไข"
                        aria-label="แก้ไข"
                        className={cn(
                          dashboardGhostButtonClass,
                          "min-h-[36px] min-w-[36px] p-2 text-[#d97706] hover:text-[#f59e0b]"
                        )}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}

                    {canDelete(submission.status) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteClick(submission)}
                        title="ลบ"
                        aria-label="ลบ"
                        className={cn(
                          dashboardGhostButtonClass,
                          "min-h-[36px] min-w-[36px] p-2 text-[#ef4444] hover:bg-red-500/10 hover:text-red-400"
                        )}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <Divider className="my-3.5" />

                {submission.status === "REJECTED" && submission.rejectionReason ? (
                  <div
                    className={cn(
                      dashboardInsetSurfaceClass,
                      "mb-2.5 border-red-500/20 bg-red-500/[0.08] p-3"
                    )}
                  >
                    <p className="mb-1 text-sm font-semibold text-[#ef4444]">
                      เหตุผลที่ไม่ผ่าน
                    </p>
                    <p className="text-sm text-[#9ca3af]">
                      {submission.rejectionReason}
                    </p>
                  </div>
                ) : null}

                {submission.status === "APPROVED" &&
                submission.publishedSlug ? (
                  <LinkButton
                    size="sm"
                    href={`/${encodeURIComponent(submission.publishedSlug)}`}
                    variant="outlined"
                    className="mt-1"
                  >
                    เปิดหน้าที่เผยแพร่แล้ว
                  </LinkButton>
                ) : submission.status === "APPROVED" ? (
                  <p className="min-h-6 text-sm text-magga-text-secondary">
                    {submission.approvedMangaId ? "อนุมัติแล้ว · ยังไม่เผยแพร่" : "ผลงานไม่พร้อมให้เปิดอ่าน"}
                  </p>
                ) : null}
              </div>
            </DashboardSurface>
          ))}
        </div>
      )}

      <Modal
        open={deleteDialogOpen}
        onClose={() => {
          if (!isDeleting) setDeleteDialogOpen(false);
        }}
        disableBackdropClose={isDeleting}
        maxWidth="xs"
        title="ยืนยันการลบ"
      >
        <div className="px-5 py-4">
          <p className="text-sm text-[#f4f4f5]">
            คุณต้องการลบ <strong>{selectedSubmission?.title}</strong> ใช่หรือไม่?
          </p>
          <p className="mt-2 text-sm text-[#a1a1aa]">
            การลบนี้ไม่สามารถยกเลิกได้
          </p>
        </div>
        <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.06] px-5 py-4">
          <button
            type="button"
            onClick={() => setDeleteDialogOpen(false)}
            disabled={isDeleting}
            className={maggaGhostBtnClass}
          >
            ยกเลิก
          </button>
          <MaggaGlassButton
            tone="danger"
            onClick={handleDeleteConfirm}
            disabled={isDeleting}
            icon={
              isDeleting ? (
                <Spinner size={16} className="text-white" />
              ) : undefined
            }
            iconPosition="start"
            className="rounded-[10px]"
          >
            {isDeleting ? "กำลังลบ..." : "ลบรายการ"}
          </MaggaGlassButton>
        </div>
      </Modal>
    </div>
  );
}
