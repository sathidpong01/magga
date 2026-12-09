"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { ChevronDown, MessageCircle } from "lucide-react";
import {
  Alert,
  Divider,
  MaggaGlassButton,
  Spinner,
  maggaGhostBtnClass,
} from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";
import CommentBox from "./CommentBox";
import CommentList, { type PublicComment } from "./CommentList";
import { commentSectionClassName } from "./CommentSectionPlaceholder";

interface CommentSectionProps {
  mangaId: string;
  imageIndex?: number | null;
  title?: string;
}

export default function CommentSection({
  mangaId,
  imageIndex = null,
  title = "ความคิดเห็น",
}: CommentSectionProps) {
  const [comments, setComments] = useState<PublicComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [failedCursor, setFailedCursor] = useState<string | undefined>();

  const requestRef = useRef<AbortController | null>(null);
  const fetchComments = useCallback(
    async (cursor?: string) => {
      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;
      setLoadError("");
      try {
        const loadingMore = !!cursor;
        if (loadingMore) {
          setIsLoadingMore(true);
        } else {
          setIsLoading(true);
        }

        const params = new URLSearchParams({
          mangaId,
          limit: "10",
          includeReplies: "false",
        });
        if (imageIndex !== null) {
          params.append("imageIndex", String(imageIndex));
        }
        if (cursor) {
          params.append("cursor", cursor);
        }

        const res = await fetch(`/api/comments?${params}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to fetch");

        const data = await res.json();
        if (controller.signal.aborted) return;

        if (loadingMore) {
          setComments((prev) => [
            ...new Map(
              [...prev, ...(data.comments || [])].map(
                (comment: PublicComment) => [comment.id, comment],
              ),
            ).values(),
          ]);
        } else {
          setComments(data.comments || []);
        }
        setNextCursor(data.nextCursor || null);

        if (!loadingMore) {
          setTotalCount(data.comments?.length || 0);
        } else {
          setTotalCount((prev) => prev + (data.comments?.length || 0));
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Error fetching comments:", error);
        setFailedCursor(cursor);
        setLoadError("โหลดความคิดเห็นไม่ได้ กรุณาลองใหม่อีกครั้ง");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [mangaId, imageIndex],
  );

  useEffect(() => {
    setComments([]);
    setTotalCount(0);
    void fetchComments();
    return () => requestRef.current?.abort();
  }, [fetchComments]);

  const handleLoadMore = () => {
    if (nextCursor && !isLoadingMore) {
      void fetchComments(nextCursor);
    }
  };

  const handleRefresh = (updated?: PublicComment, created = false) => {
    if (!updated) return;
    setComments((previous) =>
      previous.map((root) => {
        if (root.id === updated.id) return { ...root, ...updated };
        if (updated.parentId === root.id) {
          const children = root.replies || [];
          const exists = children.some((child) => child.id === updated.id);
          if (!exists && !created) return root;
          return {
            ...root,
            replies: exists
              ? children.map((child) =>
                  child.id === updated.id ? updated : child,
                )
              : [...children, updated],
            replyCount: (root.replyCount || children.length) + (exists ? 0 : 1),
          };
        }
        return root;
      }),
    );
  };

  return (
    <div className={commentSectionClassName}>
      {/* Header - seamless, no box */}
      <div className="mb-6 flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-magga-text-secondary" />
        <h2 className="text-xl font-semibold text-white">{title}</h2>
        <span className="text-sm text-magga-text-secondary">
          ({totalCount}
          {nextCursor ? "+" : ""})
        </span>
      </div>

      {/* Comment Input */}
      <CommentBox
        mangaId={mangaId}
        imageIndex={imageIndex}
        onCommentCreated={(comment) => {
          if (comment)
            setComments((previous) => [
              comment,
              ...previous.filter((item) => item.id !== comment.id),
            ]);
          if (comment) setTotalCount((previous) => previous + 1);
        }}
      />

      <Divider className="my-6" />

      {loadError && (
        <Alert
          severity="error"
          className="mb-4"
          action={
            <button
              type="button"
              disabled={isLoading || isLoadingMore}
              onClick={() => void fetchComments(failedCursor)}
              className={cn(maggaGhostBtnClass, "min-h-[32px] px-2.5 text-xs text-red-100 hover:bg-white/10")}
            >
              ลองใหม่
            </button>
          }
        >
          {loadError}
        </Alert>
      )}

      {/* Comments List */}
      {isLoading && comments.length === 0 ? (
        <div className="flex justify-center py-8">
          <Spinner size={32} label="กำลังโหลดความคิดเห็น" />
        </div>
      ) : (
        <>
          {(!loadError || comments.length > 0) && (
            <CommentList
              comments={comments}
              mangaId={mangaId}
              imageIndex={imageIndex}
              onRefresh={handleRefresh}
            />
          )}

          {/* Load More Button */}
          {nextCursor && (
            <div className="mt-6 flex justify-center">
              <MaggaGlassButton
                tone="neutral"
                material="tinted"
                size="md"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                icon={
                  isLoadingMore ? (
                    <Spinner size={16} />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )
                }
                iconPosition="start"
                className="rounded-[10px]"
              >
                {isLoadingMore ? "กำลังโหลด..." : "โหลดเพิ่มเติม"}
              </MaggaGlassButton>
            </div>
          )}
        </>
      )}
    </div>
  );
}
