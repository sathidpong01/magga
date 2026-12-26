"use client";
import { requestCommentIdentity } from "./identity-request";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { EmojiStyle, Theme } from "emoji-picker-react";
import { Image as ImageIcon, Smile, X } from "lucide-react";
import {
  Alert,
  Avatar,
  MaggaGlassButton,
  Spinner,
  maggaGhostBtnClass,
  maggaIconButtonClass,
  maggaInputClass,
} from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";
import {
  CommentActor,
  commentRequest,
  GuestVerification,
} from "./guest-client";
import { useSession } from "@/lib/auth-client";
import type { PublicComment } from "./CommentList";
import { getCommentDraft, setCommentDraft } from "@/lib/reader-storage";

const EmojiPicker = dynamic(() => import("emoji-picker-react"), { ssr: false });

interface Props {
  mangaId: string;
  imageIndex?: number | null;
  parentId?: string;
  onCommentCreated?: (comment?: PublicComment) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export default function CommentBox({
  mangaId,
  imageIndex = null,
  parentId,
  onCommentCreated,
  placeholder = "แสดงความคิดเห็น...",
  autoFocus = false,
}: Props) {
  const { data: session } = useSession();
  const actorId = session?.user?.id;
  const fieldId = useId();
  const [actor, setActor] = useState<CommentActor | null>(null);
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [identityLoaded, setIdentityLoaded] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const emojiContainerRef = useRef<HTMLDivElement>(null);
  const [content, setContent] = useState("");
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [assetId, setAssetId] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");
  const [identityError, setIdentityError] = useState("");
  const [notice, setNotice] = useState("");
  const [verificationRequest, setVerificationRequest] = useState(0);
  const [hydratedDraft, setHydratedDraft] = useState<string | null>(null);
  const draftKey = identityLoaded
    ? `${actorId ? `member:${actorId}` : actor?.publicCode ? `guest:${actor.publicCode}` : "unverified"}:${mangaId}:${imageIndex ?? "all"}:${parentId || "root"}`
    : null;
  const latestDraft = useRef<{
    key: string;
    content: string;
    name: string;
  } | null>(null);
  if (draftKey && hydratedDraft === draftKey)
    latestDraft.current = { key: draftKey, content, name };
  const input = useRef<HTMLInputElement>(null);
  const submission = useRef<{ fingerprint: string; key: string } | null>(null);
  const submitting = useRef(false);
  const identityGeneration = useRef(0);

  useEffect(() => {
    if (!emojiOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        emojiContainerRef.current &&
        !emojiContainerRef.current.contains(event.target as Node)
      ) {
        setEmojiOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setEmojiOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [emojiOpen]);

  useEffect(() => {
    if (!draftKey || hydratedDraft === draftKey) return;
    if (submitting.current) {
      setHydratedDraft(draftKey);
      return;
    }
    let saved;
    try {
      saved = getCommentDraft(sessionStorage, draftKey);
    } catch {
      /* Optional browser state. */
    }
    setContent(saved?.content || "");
    setName(saved?.name || "");
    if (saved?.content) setNotice("ดึงข้อความที่พิมพ์ค้างไว้กลับมาแล้ว");
    setHydratedDraft(draftKey);
  }, [draftKey, hydratedDraft]);

  useEffect(() => {
    if (!draftKey || hydratedDraft !== draftKey) return;
    const timer = setTimeout(() => {
      try {
        setCommentDraft(sessionStorage, draftKey, content, name);
      } catch {
        /* Disabled storage. */
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [content, name, draftKey, hydratedDraft]);

  useEffect(() => {
    const save = () => {
      const draft = latestDraft.current;
      if (draft)
        try {
          setCommentDraft(sessionStorage, draft.key, draft.content, draft.name);
        } catch {
          /* Disabled storage. */
        }
    };
    window.addEventListener("pagehide", save);
    return () => {
      save();
      window.removeEventListener("pagehide", save);
    };
  }, []);

  const loadIdentity = useCallback(async () => {
    const generation = ++identityGeneration.current;
    setIdentityLoaded(false);
    setActor(null);
    try {
      const result = await requestCommentIdentity(actorId || "guest");
      if (generation !== identityGeneration.current) return;
      setActor(result.actor);
      setSiteKey(result.turnstileSiteKey);
      setIdentityLoaded(true);
      setIdentityError("");
    } catch (cause) {
      if (generation !== identityGeneration.current) return;
      setIdentityError(
        cause instanceof Error ? cause.message : "โหลดข้อมูลไม่สำเร็จ ลองใหม่อีกครั้ง",
      );
    }
  }, [actorId]);

  useEffect(() => {
    const generation = identityGeneration;
    void loadIdentity();
    const refreshIdentity = () => {
      void loadIdentity();
    };
    window.addEventListener("magga-comment-identity", refreshIdentity);
    return () => {
      ++generation.current;
      window.removeEventListener("magga-comment-identity", refreshIdentity);
    };
  }, [loadIdentity, actorId]);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const submit = async () => {
    if (
      submitting.current ||
      (!content.trim() && !file) ||
      content.length > 500
    )
      return;
    if (!identityLoaded) {
      await loadIdentity();
      return;
    }
    if ((!actor || actor.requiresVerification) && !token) {
      setVerificationRequest((value) => value + 1);
      setError("ยืนยันด้านล่างแล้วกดส่งอีกครั้ง ข้อความและรูปของคุณยังอยู่");
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!actor || actor.requiresVerification) {
        setPhase("กำลังยืนยัน...");
        const identity = await commentRequest<{ actor: CommentActor }>(
          "/api/comments/identity",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              challengeToken: token,
              displayName: name.trim() || undefined,
            }),
          },
        );
        setActor(identity.actor);
        setToken(null);
      }
      let currentAsset = assetId;
      if (file && !currentAsset) {
        setPhase("กำลังอัปโหลดรูป...");
        const form = new FormData();
        form.append("file", file);
        const uploaded = await commentRequest<{ assetId: string }>(
          "/api/comments/upload",
          { method: "POST", body: form },
        );
        currentAsset = uploaded.assetId;
        setAssetId(currentAsset);
      }
      setPhase("กำลังส่ง...");
      const fingerprint = JSON.stringify([
        mangaId,
        imageIndex,
        parentId,
        content.trim(),
        currentAsset,
      ]);
      if (submission.current?.fingerprint !== fingerprint)
        submission.current = { fingerprint, key: crypto.randomUUID() };
      const result = await commentRequest<{ comment: PublicComment }>(
        "/api/comments",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mangaId,
            imageIndex,
            parentId,
            content: content.trim(),
            assetId: currentAsset || undefined,
            idempotencyKey: submission.current.key,
          }),
        },
      );
      setContent("");
      setName("");
      latestDraft.current = null;
      if (draftKey)
        try {
          setCommentDraft(sessionStorage, draftKey, "", "");
        } catch {
          /* Optional draft. */
        }
      setFile(null);
      setAssetId(null);
      submission.current = null;
      if (input.current) input.current.value = "";
      setNotice("ส่งความคิดเห็นแล้ว");
      onCommentCreated?.(result.comment);
      window.dispatchEvent(new Event("magga-comment-identity"));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "ส่งไม่ได้ กรุณาลองใหม่",
      );
      try {
        const identity = await commentRequest<{
          actor: CommentActor | null;
          turnstileSiteKey: string | null;
        }>("/api/comments/identity");
        setActor(identity.actor);
        setSiteKey(identity.turnstileSiteKey);
      } catch {
        /* Keep the original actionable error and draft. */
      }
    } finally {
      submitting.current = false;
      setBusy(false);
      setPhase("");
    }
  };

  return (
    <div className="flex items-start gap-3">
      <Avatar
        src={actor?.image || undefined}
        alt={actor?.name || "ผู้แสดงความคิดเห็น"}
        size={40}
        className="hidden bg-[#26262c] sm:inline-flex"
      >
        {actor?.name?.[0] || "G"}
      </Avatar>

      <div className="min-w-0 flex-1">
        <p className="mb-2 text-sm text-magga-text-secondary">
          {actor
            ? `${actor.name}${actor.kind === "guest" ? ` · ผู้เยี่ยมชม #${actor.publicCode || ""}` : ""}`
            : "แสดงความคิดเห็นและแนบรูปได้ทันทีโดยไม่ต้องสมัครสมาชิก"}
        </p>

        {!actor && (
          <div className="mb-2">
            <label htmlFor={`${fieldId}-name`} className="sr-only">
              ชื่อเล่น (ไม่จำเป็น)
            </label>
            <input
              id={`${fieldId}-name`}
              type="text"
              placeholder="ชื่อเล่น (ไม่จำเป็น)"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={busy}
              maxLength={40}
              className={cn(maggaInputClass, "min-h-[44px]")}
            />
          </div>
        )}

        <div className="rounded-lg border border-white/[0.08] bg-[#1e1e22] p-3">
          <label htmlFor={`${fieldId}-content`} className="sr-only">
            {placeholder}
          </label>
          <textarea
            id={`${fieldId}-content`}
            rows={2}
            placeholder={placeholder}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            disabled={busy}
            autoFocus={autoFocus}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                (event.ctrlKey || event.metaKey) &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                void submit();
              }
            }}
            className={cn(
              maggaInputClass,
              "min-h-[72px] max-h-[180px] resize-y leading-relaxed",
            )}
          />

          {preview && (
            <div className="relative mt-2 min-h-[120px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="ตัวอย่างรูปแนบ"
                className="max-h-[200px] max-w-full rounded-lg object-contain"
              />
              <button
                type="button"
                aria-label="นำรูปออก"
                disabled={busy}
                onClick={() => {
                  setFile(null);
                  setAssetId(null);
                  if (input.current) input.current.value = "";
                }}
                className={cn(
                  maggaIconButtonClass,
                  "absolute top-0 right-0 h-11 w-11 bg-[#26262c] text-magga-text hover:bg-[#32323a]",
                )}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              ref={input}
              type="file"
              hidden
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => {
                const next = event.target.files?.[0];
                if (!next) return;
                if (
                  next.size > 3 * 1024 * 1024 ||
                  ![
                    "image/jpeg",
                    "image/png",
                    "image/webp",
                    "image/gif",
                  ].includes(next.type)
                ) {
                  setError("รองรับ JPEG, PNG, WebP, GIF ไม่เกิน 3 MB");
                  event.target.value = "";
                  return;
                }
                setError("");
                setFile(next);
                setAssetId(null);
              }}
            />

            <button
              type="button"
              aria-label="แนบรูป"
              disabled={busy}
              onClick={() => input.current?.click()}
              className={cn(
                maggaIconButtonClass,
                "h-11 w-11 text-magga-gold hover:text-magga-gold-hover",
              )}
            >
              <ImageIcon className="h-5 w-5" />
            </button>

            <div ref={emojiContainerRef} className="relative">
              <button
                type="button"
                aria-label="เลือกอีโมจิ"
                aria-expanded={emojiOpen}
                disabled={busy}
                onClick={() => setEmojiOpen((prev) => !prev)}
                className={cn(maggaIconButtonClass, "h-11 w-11")}
              >
                <Smile className="h-5 w-5" />
              </button>

              {emojiOpen && (
                <div
                  role="dialog"
                  aria-label="เลือกอีโมจิ"
                  className="absolute bottom-full left-0 z-50 mb-2 h-[340px] w-[280px] max-w-[calc(100vw-32px)] max-h-[calc(100dvh-32px)] overflow-hidden rounded-xl border border-white/[0.1] bg-[#1e1e22] shadow-2xl"
                >
                  <EmojiPicker
                    theme={Theme.DARK}
                    emojiStyle={EmojiStyle.APPLE}
                    width="100%"
                    height="100%"
                    onEmojiClick={(data) => {
                      setContent((previous) => previous + data.emoji);
                      setEmojiOpen(false);
                    }}
                  />
                </div>
              )}
            </div>

            <span
              className={cn(
                "text-xs",
                content.length > 500
                  ? "text-red-400"
                  : "text-magga-text-secondary",
              )}
            >
              {content.length}/500
            </span>

            <MaggaGlassButton
              tone="gold"
              material="tinted"
              size="md"
              disabled={
                busy || (!content.trim() && !file) || content.length > 500
              }
              onClick={() => void submit()}
              className="ml-auto min-h-[44px] rounded-[10px]"
            >
              {busy ? (
                <span className="inline-flex items-center gap-2">
                  <Spinner size={16} className="text-[#141416]" />
                  <span>{phase}</span>
                </span>
              ) : (
                "ส่งความคิดเห็น"
              )}
            </MaggaGlassButton>
          </div>

          {(!actor || actor.requiresVerification) && (
            <GuestVerification
              siteKey={siteKey}
              onToken={setToken}
              requested={verificationRequest}
            />
          )}
        </div>

        {(!actor || actor.kind === "guest") && (
          <p className="mt-2 text-xs text-magga-text-secondary">
            ระบบจะจำสิทธิ์การแก้ไข/ลบไว้ในเบราว์เซอร์นี้
            หากล้างคุกกี้จะกลับมาแก้ข้อความเดิมไม่ได้
          </p>
        )}

        <div className="mt-2 min-h-[28px]" aria-live="polite">
          {(error || identityError) && (
            <Alert
              severity="error"
              action={
                !identityLoaded ? (
                  <button
                    type="button"
                    onClick={() => void loadIdentity()}
                    className={cn(maggaGhostBtnClass, "min-h-[32px] px-2.5 text-xs text-red-100 hover:bg-white/10")}
                  >
                    ลองใหม่
                  </button>
                ) : undefined
              }
            >
              {error || identityError}
            </Alert>
          )}
          {notice && <p className="text-sm text-emerald-400">{notice}</p>}
          {notice === "ดึงข้อความที่พิมพ์ค้างไว้กลับมาแล้ว" && (
            <button
              type="button"
              onClick={() => {
                setContent("");
                setName("");
                setNotice("");
              }}
              className={cn(maggaGhostBtnClass, "mt-1 min-h-[44px] text-magga-gold-hover")}
            >
              ล้างข้อความ
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
