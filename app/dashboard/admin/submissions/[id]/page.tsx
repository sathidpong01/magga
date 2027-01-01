"use client";

import { useDashboardReturn } from "@/app/components/dashboard/DashboardListMemory";
import SubmissionDetailLoading from "./loading";

import { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Pencil,
  User,
  Calendar,
  Image as ImageIcon,
  FileText,
} from "lucide-react";
import { authFetch } from "@/lib/auth-fetch";
import Image from "next/image";
import { cn } from "@/lib/cn";
import { authorSocialLinks, type AuthorSocialLink } from "@/lib/author-social-links";
import { maggaColors } from "@/lib/design-tokens";
import { DashboardStatusBadge, dashboardInsetSurfaceClass, dashboardSurfaceClass } from "@/app/components/dashboard/system";
import {
  Alert,
  Avatar,
  Chip,
  Divider,
  MaggaGlassActionButton,
  MaggaGlassButton,
  Modal,
  Spinner,
  maggaGhostBtnClass,
  maggaInputClass,
  maggaLabelClass,
  maggaSelectClass,
} from "@/app/components/ui/primitives";

type Category = { id: string; name: string };
type Tag = { id: string; name: string };

export default function SubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const submissionId = resolvedParams.id;

  const router = useRouter();
  const returnTo = useDashboardReturn("/dashboard/admin/submissions");
  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    slug: "",
    description: "",
    categoryId: "",
    tagIds: [] as string[],
  });
  const [tagSearch, setTagSearch] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);

  // Action State
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [approveError, setApproveError] = useState("");

  // Approve Form
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [reviewNote, setReviewNote] = useState("");

  // Reject Form
  const [rejectionReason, setRejectionReason] = useState("");

  // Image Preview
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const actionPending = useRef(false);
  const actionController = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    actionController.current = controller;
    setLoading(true);
    setError("");
    setSubmission(null);
    setIsEditing(false);
    setApproveOpen(false);
    setRejectOpen(false);
    setRejectionReason("");
    setReviewNote("");
    setPublishImmediately(true);
    setApproveError("");

    const fetchData = async () => {
      try {
        const [subRes, catRes, tagRes] = await Promise.all([
          authFetch(`/api/admin/submissions/${submissionId}`, {
            signal: controller.signal,
          }),
          fetch("/api/categories", { signal: controller.signal }),
          fetch("/api/tags", { signal: controller.signal }),
        ]);

        if (!subRes.ok) throw new Error("โหลดรายละเอียดไม่สำเร็จ");

        const subData = await subRes.json();
        const categoryData = catRes.ok ? await catRes.json() : [];
        const tagData = tagRes.ok ? await tagRes.json() : [];
        if (controller.signal.aborted) return;
        setSubmission(subData);

        setCategories(categoryData);
        setTags(tagData);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError("Failed to load data");
        console.error(err);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchData();
    return () => controller.abort();
  }, [submissionId]);

  const handleSaveEdit = async (status?: "PENDING" | "UNDER_REVIEW") => {
    if (actionPending.current) return;
    const controller = actionController.current;
    if (!controller || controller.signal.aborted) return;
    actionPending.current = true;
    setActionLoading(true);
    try {
      const res = await authFetch(`/api/admin/submissions/${submissionId}`, {
        method: "PUT",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({expectedRevision: submission.revision, ...(status ? {status} : {...editForm, categoryId: editForm.categoryId || null})}),
      });

      if (!res.ok) throw new Error((await res.json()).error || "บันทึกการแก้ไขไม่สำเร็จ");

      if (controller.signal.aborted) return;
      setIsEditing(false);
      const subRes = await authFetch(`/api/admin/submissions/${submissionId}`, {
        signal: controller.signal,
      });
      if (!subRes.ok) throw new Error("บันทึกแล้ว กรุณาโหลดหน้าใหม่");
      const data = await subRes.json();
      if (!controller.signal.aborted) setSubmission(data);
    } catch (err) {
      if (controller.signal.aborted) return;
      alert(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      actionPending.current = false;
      if (!controller.signal.aborted) setActionLoading(false);
    }
  };

  const handleApprove = async () => {
    if (actionPending.current) return;
    const controller = actionController.current;
    if (!controller || controller.signal.aborted) return;
    actionPending.current = true;
    setActionLoading(true);
    setApproveError("");
    try {
      const res = await authFetch(
        `/api/admin/submissions/${submissionId}/approve`,
        {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expectedRevision: submission.revision, reviewNote, publishImmediately }),
        }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "อนุมัติรายการไม่สำเร็จ");
      }

      if (controller.signal.aborted) return;
      setApproveOpen(false);
      router.push(`/dashboard/admin/submissions?status=APPROVED`);
      router.refresh();
    } catch (err) {
      if (controller.signal.aborted) return;
      const message = err instanceof Error ? err.message : "เกิดข้อผิดพลาดขณะอนุมัติ";
      setApproveError(message);
      throw err;
    } finally {
      actionPending.current = false;
      if (!controller.signal.aborted) setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (actionPending.current) return;
    const controller = actionController.current;
    if (!controller || controller.signal.aborted) return;
    if (!rejectionReason.trim()) return;
    actionPending.current = true;
    setActionLoading(true);
    try {
      const res = await authFetch(
        `/api/admin/submissions/${submissionId}/reject`,
        {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expectedRevision: submission.revision, rejectionReason, reviewNote }),
        }
      );

      if (!res.ok) throw new Error((await res.json()).error || "ปฏิเสธรายการไม่สำเร็จ");

      if (controller.signal.aborted) return;
      router.push(`/dashboard/admin/submissions?status=REJECTED`);
      router.refresh();
    } catch (err) {
      if (controller.signal.aborted) return;
      alert(err instanceof Error ? err.message : "ปฏิเสธรายการไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      actionPending.current = false;
      if (!controller.signal.aborted) setActionLoading(false);
      setRejectOpen(false);
    }
  };

  if (loading) return <SubmissionDetailLoading />;

  if (error || !submission)
    return (
      <div className="p-8">
        <Alert severity="error">{error || "ไม่พบข้อมูล"}</Alert>
      </div>
    );

  const pages = Array.isArray(submission.pages) ? submission.pages : [];
  const credits: AuthorSocialLink[] = submission.authorProposal?.credits ??
    (submission.author ? authorSocialLinks(submission.author) : []);
  const selectedTags = tags.filter((t) => editForm.tagIds.includes(t.id));
  const filteredAvailableTags = tags.filter(
    (t) =>
      !editForm.tagIds.includes(t.id) &&
      t.name.toLowerCase().includes(tagSearch.trim().toLowerCase())
  );

  return (
    <div className="mx-auto max-w-[1400px]">
      {/* Header / Summary Card */}
      <div className={cn(dashboardSurfaceClass, "mb-6 p-6 shadow-none")}>
        <button
          type="button"
          onClick={() => router.push(returnTo(), { scroll: false })}
          className="mb-6 inline-flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs font-semibold tracking-[0.05em] text-[#a1a1aa] transition hover:text-[#d97706]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>กลับหน้ารายการ</span>
        </button>

        <div className="flex flex-wrap items-start gap-6 md:flex-nowrap">
          {/* Cover Thumbnail */}
          <div className="relative h-[160px] w-[120px] shrink-0 overflow-hidden rounded-[14px] shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
            <Image
              src={submission.coverImage}
              alt={submission.title}
              fill
              sizes="120px"
              style={{ objectFit: "cover" }}
            />
          </div>

          {/* Title & Meta */}
          <div className="min-w-0 flex-1 basis-full [overflow-wrap:anywhere] sm:basis-0">
            <h1 className="text-[1.75rem] leading-[1.75] font-bold text-[#f4f4f5] sm:text-[2.125rem]">
              {submission.title}
            </h1>

            <div className="mt-2 mb-4 flex flex-wrap items-center gap-4">
              <DashboardStatusBadge status={submission.status} />
              <div className="flex items-center gap-1.5 text-[#a1a1aa]">
                <Calendar className="h-4 w-4" />
                <span className="font-mono text-[0.85rem] font-bold text-[#a1a1aa]">
                  {new Date(submission.submittedAt).toLocaleDateString(
                    "th-TH",
                    {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }
                  )}
                </span>
              </div>
            </div>

            <p className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-[#a1a1aa] [overflow-wrap:anywhere]">
              ส่งโดย:{" "}
              <span className="font-bold text-[#f4f4f5]">
                {submission.user.name || submission.user.username}
              </span>{" "}
              ({submission.user.email})
            </p>

            {/* Actions for Pending */}
            {!isEditing && (submission.status === "PENDING" ||
              submission.status === "UNDER_REVIEW") && (
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className={maggaGhostBtnClass} disabled={actionLoading}
                  onClick={() => void handleSaveEdit(submission.status === "PENDING" ? "UNDER_REVIEW" : "PENDING")}>
                  {submission.status === "PENDING" ? "เริ่มตรวจและล็อกการแก้ไข" : "คืนคิวให้ผู้ส่งแก้ไข"}
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setRejectOpen(true)}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[10px] border border-red-500/40 bg-transparent px-5 py-2 text-sm font-bold text-red-400 transition hover:border-red-500 hover:bg-red-500/10"
                >
                  <XCircle className="h-4 w-4" />
                  <span>ปฏิเสธ</span>
                </button>
                <MaggaGlassButton
                  tone="gold"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  iconPosition="start"
                  disabled={actionLoading}
                  onClick={() => {
                    setApproveError("");
                    setApproveOpen(true);
                  }}
                  className="rounded-[10px] px-5"
                >
                  อนุมัติ
                </MaggaGlassButton>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="lg:col-span-8">
          {/* Description Card */}
          <div className={cn(dashboardSurfaceClass, "mb-6 p-6 shadow-none")}>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-[#d97706]" />
                <h2 className="text-[0.95rem] font-semibold tracking-[0.02em] text-[#f4f4f5]">
                  รายละเอียด
                </h2>
              </div>
              {!isEditing &&
                (submission.status === "PENDING" ||
                  submission.status === "UNDER_REVIEW") && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => {
                      setTagSearch("");
                      setEditForm({
                        title: submission.title,
                        slug: submission.slug || "",
                        description: submission.description || "",
                        categoryId: submission.categoryId || "",
                        tagIds: submission.tags.map((item: {tagId:string}) => item.tagId),
                      });
                      setIsEditing(true);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#d97706] transition hover:bg-[#d97706]/10"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>แก้ไข</span>
                  </button>
                )}
            </div>

            <div className={cn(dashboardInsetSurfaceClass,"mb-5 min-h-24 p-4 text-sm [overflow-wrap:anywhere]")} style={{color:maggaColors.textSecondary}}>
              <p>ผู้แต่ง　{submission.authorProposal?.name || submission.author?.name || "ไม่ระบุ"}
                {submission.authorProposal && !submission.authorId && <strong style={{color:maggaColors.archiveGoldHover}}> · เสนอสร้างเมื่ออนุมัติ</strong>}
              </p>
              {credits.map((credit,index) => (
                <p key={index}>{credit.label || "เครดิต"} · {credit.url}{credit.icon && " · ไอคอน " + credit.icon}</p>
              ))}
              <p>หมวดหมู่　{submission.category?.name || "ไม่ระบุ"}</p>
              <p>แท็ก　{submission.tags.map((item:{tag:{name:string}}) => item.tag.name).join(" · ") || "ไม่ระบุ"}</p>
              <p>ลิงก์　/{submission.slug}</p>
            </div>
            {isEditing ? (
              <div className="flex flex-col gap-5">
                <div>
                  <label htmlFor="sub-edit-title" className={maggaLabelClass}>
                    ชื่อเรื่อง
                  </label>
                  <input
                    id="sub-edit-title"
                    type="text"
                    value={editForm.title}
                    onChange={(e) =>
                      setEditForm({ ...editForm, title: e.target.value })
                    }
                    className={maggaInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="sub-edit-slug" className={maggaLabelClass}>
                    Slug
                  </label>
                  <input
                    id="sub-edit-slug"
                    type="text"
                    value={editForm.slug}
                    onChange={(e) =>
                      setEditForm({ ...editForm, slug: e.target.value })
                    }
                    className={maggaInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="sub-edit-desc" className={maggaLabelClass}>
                    คำอธิบาย
                  </label>
                  <textarea
                    id="sub-edit-desc"
                    rows={3}
                    value={editForm.description}
                    onChange={(e) =>
                      setEditForm({ ...editForm, description: e.target.value })
                    }
                    className={maggaInputClass}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="submission-category"
                      className={maggaLabelClass}
                    >
                      หมวดหมู่
                    </label>
                    <select
                      id="submission-category"
                      value={editForm.categoryId}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          categoryId: e.target.value,
                        })
                      }
                      className={maggaSelectClass}
                    >
                      <option value="">ไม่ระบุ</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="sub-edit-tags" className={maggaLabelClass}>
                      แท็ก
                    </label>
                    <div className="rounded-[10px] border border-white/[0.08] bg-[#17181c] p-2.5">
                      {selectedTags.length > 0 && (
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {selectedTags.map((tag) => (
                            <Chip
                              key={tag.id}
                              label={tag.name}
                              tone="gold"
                              size="sm"
                              onDelete={() =>
                                setEditForm({
                                  ...editForm,
                                  tagIds: editForm.tagIds.filter(
                                    (id) => id !== tag.id
                                  ),
                                })
                              }
                            />
                          ))}
                        </div>
                      )}
                      <input
                        id="sub-edit-tags"
                        type="text"
                        placeholder="ค้นหาเพื่อเพิ่มแท็ก..."
                        value={tagSearch}
                        onChange={(e) => setTagSearch(e.target.value)}
                        className="w-full bg-transparent px-1 py-1 text-sm text-[#f4f4f5] placeholder:text-[#71717a] outline-none"
                      />
                      {filteredAvailableTags.length > 0 && (
                        <div className="mt-2 flex max-h-[120px] flex-wrap gap-1.5 overflow-y-auto border-t border-white/[0.06] pt-2">
                          {filteredAvailableTags.slice(0, 30).map((tag) => (
                            <button
                              key={tag.id}
                              type="button"
                              onClick={() => {
                                setEditForm({
                                  ...editForm,
                                  tagIds: [...editForm.tagIds, tag.id],
                                });
                                setTagSearch("");
                              }}
                              className="cursor-pointer rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-xs font-medium text-[#a1a1aa] transition hover:border-[#d97706]/50 hover:text-[#f59e0b]"
                            >
                              + {tag.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className={maggaGhostBtnClass}
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveEdit()}
                    disabled={actionLoading}
                    className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-[10px] bg-[#d97706] px-5 py-2 text-sm font-bold text-[#141416] transition hover:bg-[#f59e0b] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {actionLoading ? "กำลังบันทึก..." : "บันทึก"}
                  </button>
                </div>
              </div>
            ) : (
              <p
                className={cn(
                  "leading-[1.8]",
                  submission.description ? "text-[#f4f4f5]" : "text-[#a1a1aa]"
                )}
              >
                {submission.description || "ไม่มีคำอธิบาย"}
              </p>
            )}
          </div>

          {/* Pages Preview Card */}
          <div className={cn(dashboardSurfaceClass, "p-6 shadow-none")}>
            <div className="mb-6 flex items-center gap-2.5">
              <ImageIcon className="h-5 w-5 text-[#d97706]" />
              <h2 className="text-[0.95rem] font-semibold tracking-[0.02em] text-[#f4f4f5]">
                ตัวอย่างหน้า
              </h2>
              <Chip
                label={`${pages.length} หน้า`}
                size="sm"
                className="ml-2 bg-[#17181c] text-[#a1a1aa]"
              />
            </div>

            <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-4">
              {pages.map((url: string, idx: number) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setPreviewImage(url)}
                  className="relative w-full cursor-pointer overflow-hidden rounded-[14px] pt-[140%] text-left transition duration-200 hover:scale-[1.03] hover:shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
                >
                  <Image
                    src={url}
                    loading="lazy"
                    alt={`หน้า ${idx + 1}`}
                    fill
                    sizes="120px"
                    style={{ objectFit: "cover" }}
                  />
                  <div className="absolute right-0 bottom-0 left-0 bg-black/70 py-1 text-center">
                    <span className="text-xs font-semibold text-[#f4f4f5]">
                      {idx + 1}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {pages.length === 0 && (
              <div className="p-8 text-center text-[0.85rem] font-bold text-[#a1a1aa]">
                ไม่มีตัวอย่างหน้า
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="self-start lg:sticky lg:top-6 lg:col-span-4">
          {/* Submitter Card */}
          <div className={cn(dashboardSurfaceClass, "mb-6 p-6 shadow-none")}>
            <div className="mb-5 flex items-center gap-2.5">
              <User className="h-5 w-5 text-[#d97706]" />
              <h2 className="text-[0.95rem] font-semibold tracking-[0.02em] text-[#f4f4f5]">
                ข้อมูลผู้ส่ง
              </h2>
            </div>

            <div className="mb-4 flex min-w-0 items-center gap-4">
              <Avatar
                src={submission.user.image}
                alt={submission.user.name || ""}
                size={56}
                className="border-2 border-white/[0.08]"
              />
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="text-base font-semibold text-[#f4f4f5]">
                  {submission.user.name ||
                    submission.user.username ||
                    "ไม่ระบุชื่อ"}
                </p>
                <p className="text-sm text-[#a1a1aa]">
                  {submission.user.email}
                </p>
              </div>
            </div>

            <Divider className="my-4" />

            <div className="flex items-center gap-2.5 text-[#a1a1aa]">
              <Calendar className="h-4 w-4 shrink-0 text-[#d97706]" />
              <div className="text-[0.8rem] font-semibold">
                สมาชิกตั้งแต่{" "}
                <span className="font-mono text-[#f4f4f5]">
                  {new Date(submission.user.createdAt).toLocaleDateString(
                    "th-TH",
                    {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Cover Card */}
          <div className={cn(dashboardSurfaceClass, "p-6 shadow-none")}>
            <div className="mb-4 flex items-center gap-2.5">
              <ImageIcon className="h-5 w-5 text-[#d97706]" />
              <h2 className="text-[0.95rem] font-semibold tracking-[0.02em] text-[#f4f4f5]">
                ภาพหน้าปก
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setPreviewImage(submission.coverImage)}
              className="relative block w-full cursor-pointer overflow-hidden rounded-[14px] pt-[140%] transition-transform duration-200 hover:scale-[1.02]"
            >
              <Image
                src={submission.coverImage}
                alt="Cover"
                fill
                sizes="(max-width: 1200px) 100vw, 33vw"
                style={{ objectFit: "cover" }}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Image Preview Modal */}
      <Modal
        open={!!previewImage}
        onClose={() => setPreviewImage(null)}
        maxWidth="xl"
        ariaLabel="ดูตัวอย่างรูปภาพ"
        className="border-0 bg-transparent shadow-none"
      >
        <div
          onClick={() => setPreviewImage(null)}
          className="flex cursor-pointer items-center justify-center p-2"
        >
          {previewImage && (
            <div className="relative h-[85vh] w-[90vw] max-h-[1100px] max-w-[1100px]">
              <Image
                src={previewImage}
                alt="Preview"
                fill
                style={{ objectFit: "contain", borderRadius: 8 }}
              />
            </div>
          )}
        </div>
      </Modal>

      {/* Approve Modal */}
      <Modal
        open={approveOpen}
        onClose={() => {
          if (!actionLoading) setApproveOpen(false);
        }}
        disableBackdropClose={actionLoading}
        maxWidth="sm"
        title={
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-[#d97706]" />
            <span>อนุมัติคำขอส่งมังงะ</span>
          </div>
        }
      >
        <div className="px-5 py-4">
          <Alert severity="info" className="mb-5">
            การอนุมัติรายการนี้จะสร้างข้อมูลมังงะเข้าสู่ระบบทันที
          </Alert>
          {approveError && (
            <Alert severity="error" className="mb-4">
              {approveError}
            </Alert>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={publishImmediately}
              aria-label="เผยแพร่ทันทีหลังอนุมัติ"
              disabled={actionLoading}
              onClick={() => setPublishImmediately((prev) => !prev)}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] disabled:cursor-not-allowed disabled:opacity-45",
                publishImmediately
                  ? "border-[#f59e0b]/60 bg-[#d97706]"
                  : "border-white/15 bg-white/10"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block h-4 w-4 rounded-full bg-[#f4f4f5] shadow transition-transform",
                  publishImmediately ? "translate-x-[22px]" : "translate-x-[3px]"
                )}
              />
            </button>
            <span className="text-[0.85rem] font-bold text-[#a1a1aa]">
              เผยแพร่ทันทีหลังอนุมัติ
            </span>
          </div>

          <div className="mt-4">
            <label htmlFor="approve-review-note" className={maggaLabelClass}>
              บันทึกภายใน (ไม่บังคับ)
            </label>
            <textarea
              id="approve-review-note"
              rows={2}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              className={maggaInputClass}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/[0.06] bg-black/20 px-5 py-4">
          <button
            type="button"
            disabled={actionLoading}
            onClick={() => setApproveOpen(false)}
            className={maggaGhostBtnClass}
          >
            ยกเลิก
          </button>
          <MaggaGlassActionButton
            tone="gold"
            onAction={handleApprove}
            disabled={actionLoading}
            pendingLabel="กำลังอนุมัติ..."
            successLabel="อนุมัติแล้ว"
            errorLabel="อนุมัติไม่สำเร็จ ลองใหม่"
            resetKey={approveOpen}
            icon={<CheckCircle2 className="h-4 w-4" />}
          >
            ยืนยันการอนุมัติ
          </MaggaGlassActionButton>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        open={rejectOpen}
        onClose={() => {
          if (!actionLoading) setRejectOpen(false);
        }}
        disableBackdropClose={actionLoading}
        maxWidth="sm"
        title={
          <div className="flex items-center gap-2.5">
            <XCircle className="h-5 w-5 text-red-400" />
            <span>ปฏิเสธคำขอส่งมังงะ</span>
          </div>
        }
      >
        <div className="px-5 py-4">
          <Alert severity="warning" className="mb-5">
            ผู้ส่งจะเห็นเหตุผลในการปฏิเสธ โปรดระบุให้ชัดเจนและสุภาพ
          </Alert>
          <div>
            <label htmlFor="reject-reason" className={maggaLabelClass}>
              เหตุผลการปฏิเสธ (จำเป็น)
            </label>
            <textarea
              id="reject-reason"
              rows={3}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="เช่น ภาพเบลอ ไม่ได้ขนาด หรือเนื้อหาไม่เหมาะสม..."
              className={maggaInputClass}
            />
          </div>
          <div className="mt-4">
            <label htmlFor="reject-review-note" className={maggaLabelClass}>
              บันทึกภายใน (ไม่บังคับ)
            </label>
            <textarea
              id="reject-review-note"
              rows={2}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              className={maggaInputClass}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/[0.06] bg-black/20 px-5 py-4">
          <button
            type="button"
            disabled={actionLoading}
            onClick={() => setRejectOpen(false)}
            className={maggaGhostBtnClass}
          >
            ยกเลิก
          </button>
          <MaggaGlassButton
            tone="danger"
            onClick={handleReject}
            disabled={actionLoading || !rejectionReason.trim()}
            icon={
              actionLoading ? (
                <Spinner size={16} className="text-white" />
              ) : (
                <XCircle className="h-4 w-4" />
              )
            }
            iconPosition="start"
            className="rounded-[10px] px-5"
          >
            ยืนยันการปฏิเสธ
          </MaggaGlassButton>
        </div>
      </Modal>
    </div>
  );
}
