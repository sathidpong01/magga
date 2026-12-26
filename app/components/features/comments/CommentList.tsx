"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ThumbsDown, ThumbsUp, X } from "lucide-react";
import {
  Alert,
  Avatar,
  MaggaGlassButton,
  Modal,
  maggaGhostBtnClass,
  maggaIconButtonClass,
  maggaInputClass,
  maggaLabelClass,
  maggaSelectClass,
} from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";
import { useSession } from "@/lib/auth-client";
import {
  commentRequest,
  GuestVerification,
  type CommentActor,
} from "./guest-client";
import CommentBox from "./CommentBox";

export interface PublicComment {
  id: string;
  content: string;
  imageUrl: string | null;
  voteScore: number;
  createdAt: string;
  status?: string;
  parentId?: string | null;
  author: {
    kind: "guest" | "member";
    name: string | null;
    username?: string | null;
    image?: string | null;
    publicCode?: string;
  };
  user?: {
    id: string;
    name: string | null;
    username: string | null;
    image: string | null;
  } | null;
  replies?: PublicComment[];
  repliesNextCursor?: string | null;
  replyCount?: number;
}

type Capability = {
  canEdit: boolean;
  canDelete: boolean;
  userVote: number | null;
};

function CommentItem({
  comment,
  mangaId,
  imageIndex,
  onRefresh,
  capability,
  capabilities,
  isReply = false,
}: {
  comment: PublicComment;
  mangaId: string;
  imageIndex?: number | null;
  onRefresh: (updated?: PublicComment, created?: boolean) => void;
  capability?: Capability;
  capabilities: Record<string, Capability>;
  isReply?: boolean;
}) {
  const { data: session } = useSession();
  const fieldId = useId();
  const [extraReplies, setExtraReplies] = useState<PublicComment[]>([]);
  const [replyCursor, setReplyCursor] = useState<string | null>(
    comment.repliesNextCursor || null,
  );
  const [replyLoading, setReplyLoading] = useState(false);
  const [repliesOpen, setRepliesOpen] = useState(false);
  const [repliesLoaded, setRepliesLoaded] = useState(
    Boolean(comment.replies?.length),
  );
  const [ownVote, setOwnVote] = useState<number | null | undefined>();
  const [replyError, setReplyError] = useState("");
  const [extraCapabilities, setExtraCapabilities] = useState<
    Record<string, Capability>
  >({});

  useEffect(() => {
    setExtraReplies([]);
    setExtraCapabilities({});
    setReplyCursor(comment.repliesNextCursor || null);
  }, [comment.id, comment.repliesNextCursor]);

  const replyGeneration = useRef(0);
  useEffect(() => {
    const requestGeneration = replyGeneration;
    const clear = () => {
      ++requestGeneration.current;
      setExtraCapabilities({});
      setReplyLoading(false);
    };
    clear();
    window.addEventListener("magga-comment-identity", clear);
    return () => {
      ++requestGeneration.current;
      window.removeEventListener("magga-comment-identity", clear);
    };
  }, [session?.user?.id, comment.id, mangaId, imageIndex]);

  const loadReplies = async () => {
    if (replyLoading || (repliesLoaded && !replyCursor)) return;
    const generation = ++replyGeneration.current;
    setReplyLoading(true);
    setReplyError("");
    try {
      const data = await commentRequest<{
        comments: PublicComment[];
        nextCursor: string | null;
      }>(
        `/api/comments/${comment.id}/replies?limit=10${replyCursor ? `&cursor=${encodeURIComponent(replyCursor)}` : ""}`,
      );
      const ids = data.comments.map((reply) => reply.id).join(",");
      const personal = await commentRequest<{
        capabilities: Record<string, Capability>;
      }>(`/api/comments/me?ids=${encodeURIComponent(ids)}`);
      if (generation !== replyGeneration.current) return;
      setExtraReplies((previous) => [
        ...previous,
        ...data.comments.filter(
          (reply) => !previous.some((existing) => existing.id === reply.id),
        ),
      ]);
      setExtraCapabilities((previous) => ({
        ...previous,
        ...personal.capabilities,
      }));
      setReplyCursor(data.nextCursor);
      setRepliesLoaded(true);
    } catch (cause) {
      if (generation !== replyGeneration.current) return;
      setReplyError(cause instanceof Error ? cause.message : "โหลดการตอบกลับไม่สำเร็จ");
    } finally {
      if (generation === replyGeneration.current) setReplyLoading(false);
    }
  };

  const childCapabilities = { ...capabilities, ...extraCapabilities };
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.content);
  const [reply, setReply] = useState(false);
  const [replyMounted, setReplyMounted] = useState(false);
  useEffect(() => {
    if (reply) setReplyMounted(true);
  }, [reply]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [report, setReport] = useState(false);
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [reportActor, setReportActor] = useState<CommentActor | null>(null);
  const [reportSiteKey, setReportSiteKey] = useState<string | null>(null);
  const [reportToken, setReportToken] = useState<string | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!report && !editing) return;
    commentRequest<{
      actor: CommentActor | null;
      turnstileSiteKey: string | null;
    }>("/api/comments/identity")
      .then((data) => {
        setReportActor(data.actor);
        setReportSiteKey(data.turnstileSiteKey);
      })
      .catch(() => setError("โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่"));
  }, [report, editing]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const author = comment.author || {
    kind: "member",
    name: comment.user?.name,
    username: comment.user?.username,
    image: comment.user?.image,
  };
  const isDeleted = comment.status === "deleted";

  const mutate = async (url: string, method: string, body?: unknown) => {
    setBusy(true);
    setError("");
    try {
      if (method === "PATCH" && reportActor?.requiresVerification) {
        if (!reportToken)
          throw new Error("กรุณายืนยันก่อนบันทึก ข้อความที่แก้ยังอยู่");
        const identity = await commentRequest<{ actor: CommentActor }>(
          "/api/comments/identity",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ challengeToken: reportToken }),
          },
        );
        setReportActor(identity.actor);
        setReportToken(null);
      }
      const result = await commentRequest<{
        comment?: PublicComment;
        voteScore?: number;
        userVote?: number | null;
      }>(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      setEditing(false);
      setConfirmDelete(false);
      if (method === "PATCH" && result.comment) onRefresh(result.comment);
      else if (method === "DELETE")
        onRefresh({
          ...comment,
          status: "deleted",
          content: "ความคิดเห็นนี้ถูกลบแล้ว",
          imageUrl: null,
        });
      else if (typeof result.voteScore === "number") {
        setOwnVote(result.userVote ?? null);
        onRefresh({ ...comment, voteScore: result.voteScore });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ทำรายการไม่ได้");
    } finally {
      setBusy(false);
    }
  };

  const activeVote = ownVote === undefined ? capability?.userVote : ownVote;

  return (
    <div
      className={cn(
        "mb-4 flex gap-2.5",
        isReply && "ml-2 sm:ml-8",
      )}
    >
      <Avatar
        src={author.image || undefined}
        alt=""
        size={isReply ? 32 : 40}
      >
        {author.name?.[0] || "G"}
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="flex min-h-[28px] flex-wrap items-center gap-2">
          {author.kind === "member" && author.username ? (
            <Link
              href={`/profile/${encodeURIComponent(author.username)}`}
              prefetch={false}
              className="min-w-0 [overflow-wrap:anywhere] text-sm font-semibold text-magga-text no-underline hover:text-magga-gold-hover"
            >
              {author.name}
            </Link>
          ) : (
            <span className="min-w-0 [overflow-wrap:anywhere] text-sm font-semibold text-magga-text">
              {author.name || "ผู้เยี่ยมชม"}
            </span>
          )}
          {author.kind === "guest" && (
            <span className="text-xs text-magga-text-secondary">
              ผู้เยี่ยมชม #{author.publicCode}
            </span>
          )}
          <time
            dateTime={comment.createdAt}
            className="text-xs text-magga-text-secondary"
          >
            {new Date(comment.createdAt).toLocaleString("th-TH", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </time>
        </div>

        {editing ? (
          <div className="mt-2 space-y-2">
            <div>
              <label htmlFor={`${fieldId}-edit`} className={maggaLabelClass}>
                แก้ไขความคิดเห็น
              </label>
              <textarea
                id={`${fieldId}-edit`}
                rows={3}
                value={draft}
                disabled={busy}
                onChange={(event) => setDraft(event.target.value)}
                className={cn(maggaInputClass, "resize-y")}
              />
              <p className="mt-1 text-xs text-magga-text-secondary">
                {draft.length}/500
              </p>
            </div>
            {reportActor?.requiresVerification && (
              <GuestVerification
                siteKey={reportSiteKey}
                onToken={setReportToken}
              />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <MaggaGlassButton
                tone="gold"
                material="tinted"
                size="sm"
                disabled={
                  busy ||
                  draft.length > 500 ||
                  (!draft.trim() && !comment.imageUrl)
                }
                onClick={() =>
                  void mutate(`/api/comments/${comment.id}`, "PATCH", {
                    content: draft,
                  })
                }
                className="min-h-[44px] rounded-[10px]"
              >
                บันทึก
              </MaggaGlassButton>
              <MaggaGlassButton
                tone="neutral"
                material="tinted"
                size="sm"
                disabled={busy}
                onClick={() => setEditing(false)}
                className="min-h-[44px] rounded-[10px]"
              >
                ยกเลิก
              </MaggaGlassButton>
            </div>
          </div>
        ) : (
          <p className="whitespace-pre-wrap [overflow-wrap:anywhere] leading-[1.75] text-magga-text">
            {isDeleted ? "ความคิดเห็นนี้ถูกลบแล้ว" : comment.content}
          </p>
        )}

        {!isDeleted && comment.imageUrl && (
          <button
            type="button"
            onClick={() => setLightbox(true)}
            aria-label="ขยายรูปแนบ"
            className="mt-2 block max-w-full cursor-pointer border-0 bg-transparent p-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              loading="lazy"
              src={comment.imageUrl}
              alt="รูปแนบความคิดเห็น"
              className="max-h-[300px] max-w-full rounded-lg object-contain"
            />
          </button>
        )}

        {!isDeleted && (
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              aria-label={session ? "ถูกใจ" : "เข้าสู่ระบบเพื่อโหวต"}
              disabled={!session || busy}
              onClick={() =>
                void mutate(`/api/comments/${comment.id}/vote`, "POST", {
                  value: 1,
                })
              }
              className={cn(
                maggaIconButtonClass,
                "h-11 w-11",
                activeVote === 1
                  ? "text-magga-gold hover:text-magga-gold-hover"
                  : "text-magga-text-secondary",
              )}
            >
              <ThumbsUp className="h-4 w-4" />
            </button>
            <span className="min-w-[20px] text-center text-xs text-magga-text-secondary">
              {comment.voteScore}
            </span>
            <button
              type="button"
              aria-label={session ? "ไม่ถูกใจ" : "เข้าสู่ระบบเพื่อโหวต"}
              disabled={!session || busy}
              onClick={() =>
                void mutate(`/api/comments/${comment.id}/vote`, "POST", {
                  value: -1,
                })
              }
              className={cn(
                maggaIconButtonClass,
                "h-11 w-11",
                activeVote === -1
                  ? "text-magga-gold hover:text-magga-gold-hover"
                  : "text-magga-text-secondary",
              )}
            >
              <ThumbsDown className="h-4 w-4" />
            </button>
            {!isReply && (
              <button
                type="button"
                onClick={() => setReply(!reply)}
                className={cn(maggaGhostBtnClass, "min-h-[44px] text-magga-gold-hover")}
              >
                ตอบกลับ
              </button>
            )}
            {capability?.canEdit && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setDraft(comment.content);
                  setEditing(true);
                }}
                className={cn(maggaGhostBtnClass, "min-h-[44px]")}
              >
                แก้ไข
              </button>
            )}
            {capability?.canDelete && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
                className={cn(maggaGhostBtnClass, "min-h-[44px]")}
              >
                ลบ
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => setReport(!report)}
              className={cn(maggaGhostBtnClass, "min-h-[44px] text-magga-text-secondary")}
            >
              รายงาน
            </button>
          </div>
        )}

        {confirmDelete && (
          <Alert severity="warning" className="my-2">
            <div className="space-y-2">
              <p>
                ลบความคิดเห็นนี้ถาวรหรือไม่? ข้อความและรูปแนบจะถูกลบทันที
                และกู้คืนไม่ได้ การตอบกลับจะยังอยู่
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <MaggaGlassButton
                  tone="danger"
                  material="tinted"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    void mutate(`/api/comments/${comment.id}`, "DELETE")
                  }
                  className="rounded-[10px]"
                >
                  ยืนยันลบ
                </MaggaGlassButton>
                <MaggaGlassButton
                  tone="neutral"
                  material="tinted"
                  size="sm"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-[10px]"
                >
                  ยกเลิก
                </MaggaGlassButton>
              </div>
            </div>
          </Alert>
        )}

        {report && (
          <div className="my-2 space-y-2 rounded-xl border border-white/[0.08] bg-[#1e1e22] p-3">
            <div>
              <label htmlFor={`${fieldId}-reason`} className={maggaLabelClass}>
                เหตุผลที่รายงาน
              </label>
              <select
                id={`${fieldId}-reason`}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className={cn(maggaSelectClass, "min-h-[44px]")}
              >
                {[
                  ["spam", "สแปม"],
                  ["abuse", "คุกคามหรือไม่เหมาะสม"],
                  ["image", "รูปภาพมีปัญหา"],
                  ["other", "อื่น ๆ"],
                ].map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${fieldId}-details`} className={maggaLabelClass}>
                รายละเอียด (ไม่จำเป็น)
              </label>
              <textarea
                id={`${fieldId}-details`}
                rows={2}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                maxLength={500}
                className={cn(maggaInputClass, "resize-y")}
              />
            </div>
            {(!reportActor || reportActor.requiresVerification) && (
              <GuestVerification
                siteKey={reportSiteKey}
                onToken={setReportToken}
              />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <MaggaGlassButton
                tone="gold"
                material="tinted"
                size="sm"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    if (!reportActor || reportActor.requiresVerification) {
                      if (!reportToken)
                        throw new Error("กรุณายืนยันก่อนส่งรายงานครั้งแรก");
                      const identity = await commentRequest<{
                        actor: CommentActor;
                      }>("/api/comments/identity", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ challengeToken: reportToken }),
                      });
                      setReportActor(identity.actor);
                      setReportToken(null);
                    }
                    await commentRequest(`/api/comments/${comment.id}/report`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ reason, details }),
                    });
                    setReport(false);
                    setNotice("ส่งรายงานแล้ว");
                  } catch (cause) {
                    setError(
                      cause instanceof Error ? cause.message : "รายงานไม่ได้",
                    );
                    try {
                      const identity = await commentRequest<{
                        actor: CommentActor | null;
                        turnstileSiteKey: string | null;
                      }>("/api/comments/identity");
                      setReportActor(identity.actor);
                      setReportSiteKey(identity.turnstileSiteKey);
                    } catch {
                      /* Preserve the report draft and original error. */
                    }
                  } finally {
                    setBusy(false);
                  }
                }}
                className="min-h-[44px] rounded-[10px]"
              >
                ส่งรายงาน
              </MaggaGlassButton>
              <MaggaGlassButton
                tone="neutral"
                material="tinted"
                size="sm"
                onClick={() => setReport(false)}
                className="min-h-[44px] rounded-[10px]"
              >
                ยกเลิก
              </MaggaGlassButton>
            </div>
          </div>
        )}

        {session && comment.user?.id && comment.user.id !== session.user.id && (
          <button
            type="button"
            disabled={busy}
            className={cn(maggaGhostBtnClass, "min-h-[44px] text-magga-text-secondary")}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await commentRequest("/api/user/blocked-users", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ blockedUserId: comment.user?.id }),
                });
                setNotice("บล็อกผู้ใช้นี้แล้ว");
              } catch (cause) {
                setError(
                  cause instanceof Error ? cause.message : "บล็อกไม่ได้",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            บล็อกผู้ใช้
          </button>
        )}

        <div aria-live="polite">
          {error && <Alert severity="error" className="my-1">{error}</Alert>}
          {notice && <p className="text-sm text-emerald-400">{notice}</p>}
        </div>

        {!isReply && replyMounted && (
          <div className={reply ? "mt-4" : "hidden"}>
            <CommentBox
              mangaId={mangaId}
              imageIndex={imageIndex}
              parentId={comment.id}
              placeholder="ตอบกลับ..."
              onCommentCreated={(created) => {
                setReply(false);
                setRepliesOpen(true);
                if (created) onRefresh(created, true);
              }}
            />
          </div>
        )}

        {!isReply &&
          ((comment.replyCount || 0) > 0 ||
            (comment.replies?.length || 0) > 0) && (
            <button
              type="button"
              onClick={() => {
                const open = !repliesOpen;
                setRepliesOpen(open);
                if (open && !repliesLoaded) void loadReplies();
              }}
              className={cn(maggaGhostBtnClass, "min-h-[44px] text-magga-gold-hover")}
            >
              {repliesOpen
                ? "ซ่อนการตอบกลับ"
                : `ดูการตอบกลับ (${comment.replyCount ?? comment.replies?.length ?? 0})`}
            </button>
          )}

        {repliesOpen &&
          [
            ...(comment.replies || []),
            ...extraReplies.filter(
              (item) =>
                !(comment.replies || []).some((r) => r.id === item.id),
            ),
          ].map((child) => (
            <CommentItem
              key={child.id}
              comment={child}
              mangaId={mangaId}
              imageIndex={imageIndex}
              onRefresh={(updated, created) => {
                if (updated)
                  setExtraReplies((previous) =>
                    previous.map((item) =>
                      item.id === updated.id ? updated : item,
                    ),
                  );
                onRefresh(updated, created);
              }}
              capabilities={childCapabilities}
              capability={childCapabilities[child.id]}
              isReply
            />
          ))}

        {replyError && (
          <Alert severity="error" className="my-1">
            {replyError}
          </Alert>
        )}

        {repliesOpen &&
          (replyCursor || replyLoading || (replyError && !repliesLoaded)) && (
            <button
              type="button"
              disabled={replyLoading}
              onClick={() => void loadReplies()}
              className={cn(maggaGhostBtnClass, "min-h-[44px] text-magga-gold-hover")}
            >
              {replyLoading
                ? "กำลังโหลดการตอบกลับ..."
                : replyError
                  ? "ลองโหลดการตอบกลับอีกครั้ง"
                  : "ดูการตอบกลับเพิ่มเติม"}
            </button>
          )}

        <Modal
          open={lightbox}
          onClose={() => setLightbox(false)}
          ariaLabel="รูปแนบความคิดเห็น"
          maxWidth="lg"
          className="bg-[#141416]"
        >
          <div className="p-4">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                aria-label="ปิดรูป"
                onClick={() => setLightbox(false)}
                className={cn(maggaIconButtonClass, "h-11 w-11")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {comment.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={comment.imageUrl}
                alt="รูปแนบความคิดเห็นขนาดใหญ่"
                className="mx-auto max-h-[80vh] max-w-full object-contain"
              />
            )}
          </div>
        </Modal>
      </div>
    </div>
  );
}

function ScopedCommentList({
  comments,
  mangaId,
  imageIndex,
  onRefresh,
}: {
  comments: PublicComment[];
  mangaId: string;
  imageIndex?: number | null;
  onRefresh: (updated?: PublicComment, created?: boolean) => void;
}) {
  const { data: session } = useSession();
  const [capabilities, setCapabilities] = useState<Record<string, Capability>>(
    {},
  );
  const [personalComments, setPersonalComments] = useState<PublicComment[]>([]);
  const [error, setError] = useState("");
  const ids = comments
    .flatMap((comment) => [
      comment.id,
      ...(comment.replies || []).map((reply) => reply.id),
    ])
    .join(",");
  const generationRef = useRef(0);
  const load = useCallback(async () => {
    const generation = ++generationRef.current;
    setCapabilities({});
    setPersonalComments([]);
    try {
      type PersonalComments = {
        capabilities: Record<string, Capability>;
        comments: PublicComment[];
      };
      const publicIds = ids ? ids.split(",") : [];
      const firstIds = publicIds.slice(0, 100);
      const data = await commentRequest<PersonalComments>(
        `/api/comments/me?ids=${encodeURIComponent(firstIds.join(","))}&mangaId=${encodeURIComponent(mangaId)}${imageIndex != null ? `&imageIndex=${imageIndex}` : ""}`,
      );
      const nextCapabilities = { ...data.capabilities };
      const remainingIds = [
        ...publicIds.slice(100),
        ...(data.comments || [])
          .map((comment) => comment.id)
          .filter((id) => !firstIds.includes(id)),
      ];
      for (let index = 0; index < remainingIds.length; index += 100) {
        const extra = await commentRequest<PersonalComments>(
          `/api/comments/me?ids=${encodeURIComponent(remainingIds.slice(index, index + 100).join(","))}`,
        );
        Object.assign(nextCapabilities, extra.capabilities);
      }
      if (generation !== generationRef.current) return;
      setCapabilities(nextCapabilities);
      setPersonalComments(data.comments || []);
      setError("");
    } catch {
      if (generation !== generationRef.current) return;
      setCapabilities({});
      setPersonalComments([]);
      setError("ตรวจสิทธิ์จัดการความคิดเห็นไม่ได้");
    }
  }, [ids, mangaId, imageIndex]);

  useEffect(() => {
    const requestGeneration = generationRef;
    void load();
    window.addEventListener("magga-comment-identity", load);
    return () => {
      ++requestGeneration.current;
      window.removeEventListener("magga-comment-identity", load);
    };
  }, [load, session?.user?.id]);

  const ownRoots = personalComments.filter(
    (item) =>
      !item.parentId && !comments.some((comment) => comment.id === item.id),
  );
  const updateComment = (updated?: PublicComment, created?: boolean) => {
    if (updated)
      setPersonalComments((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
    onRefresh(updated, created);
  };
  const all = [...ownRoots, ...comments].map((comment) => ({
    ...comment,
    replies: [
      ...(comment.replies || []),
      ...personalComments.filter(
        (item) =>
          item.parentId === comment.id &&
          !(comment.replies || []).some((reply) => reply.id === item.id),
      ),
    ],
  }));

  return (
    <div>
      {error && (
        <Alert
          severity="warning"
          className="mb-3"
          action={
            <button
              type="button"
              onClick={() => void load()}
              className={cn(maggaGhostBtnClass, "min-h-[32px] px-2.5 text-xs text-amber-100 hover:bg-white/10")}
            >
              ลองใหม่
            </button>
          }
        >
          {error}
        </Alert>
      )}
      {all.length === 0 && (
        <p className="py-8 text-center text-sm text-magga-text-secondary">
          ยังไม่มีความคิดเห็น ร่วมเริ่มบทสนทนาได้เลย
        </p>
      )}
      {all.map((comment) => (
        <CommentItem
          key={`${session?.user?.id || "guest"}:${comment.id}`}
          comment={comment}
          mangaId={mangaId}
          imageIndex={imageIndex}
          onRefresh={updateComment}
          capabilities={capabilities}
          capability={capabilities[comment.id]}
        />
      ))}
    </div>
  );
}

export default function CommentList(props: {
  comments: PublicComment[];
  mangaId: string;
  imageIndex?: number | null;
  onRefresh: (updated?: PublicComment, created?: boolean) => void;
}) {
  const { data: session } = useSession();
  return (
    <ScopedCommentList
      key={`${session?.user?.id || "guest"}:${props.mangaId}:${props.imageIndex ?? "all"}`}
      {...props}
    />
  );
}
