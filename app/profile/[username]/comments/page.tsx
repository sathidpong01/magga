"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown, ChevronRight, Home, MessageCircle } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { useParams, useRouter } from "next/navigation";
import {
  Chip,
  MaggaGlassButton,
  Spinner,
} from "@/app/components/ui/primitives";

interface CommentWithManga {
  id: string;
  content: string;
  imageUrl: string | null;
  voteScore: number;
  createdAt: string;
  mangaId: string;
  imageIndex: number | null;
  manga: {
    id: string;
    title: string;
    slug: string;
    coverImage: string;
  } | null;
}

function formatTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return "เมื่อสักครู่";
  if (diffMins < 60) return `${diffMins} นาทีที่แล้ว`;
  if (diffHours < 24) return `${diffHours} ชั่วโมงที่แล้ว`;
  if (diffDays < 7) return `${diffDays} วันที่แล้ว`;
  return date.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function MyCommentsPage() {
  const { data: session, isPending } = useSession();
  const params = useParams();
  const router = useRouter();
  const username = params?.username as string;

  const [comments, setComments] = useState<CommentWithManga[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  const isOwnProfile =
    session?.user?.username === username || session?.user?.id === username;

  const fetchComments = useCallback(async (p: number) => {
    if (p === 1) setLoading(true);
    else setLoadingMore(true);
    try {
      const res = await fetch(`/api/user/my-comments?page=${p}`);
      if (!res.ok) return;
      const data = await res.json();
      if (p === 1) {
        setComments(data.comments || []);
      } else {
        setComments((prev) => [...prev, ...(data.comments || [])]);
      }
      setHasMore(data.hasMore);
      setPage(p);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/");
      return;
    }
    if (session) {
      if (!isOwnProfile) {
        router.push(`/profile/${username}`);
        return;
      }
      void fetchComments(1);
    }
  }, [fetchComments, isOwnProfile, isPending, router, session, username]);

  if (isPending || loading) {
    return (
      <div className="mx-auto flex w-full max-w-[900px] justify-center px-4 py-12">
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[900px] px-4 py-6 md:px-6 md:py-10">
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm">
          <li>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-magga-gold no-underline hover:text-magga-gold-hover"
            >
              <Home className="h-4 w-4" />
              <span>หน้าแรก</span>
            </Link>
          </li>
          <li aria-hidden="true" className="text-magga-text-muted">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li>
            <Link
              href={`/profile/${username}`}
              className="text-magga-gold no-underline hover:text-magga-gold-hover"
            >
              โปรไฟล์ของฉัน
            </Link>
          </li>
          <li aria-hidden="true" className="text-magga-text-muted">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li aria-current="page" className="text-[#fafafa]">
            ความคิดเห็น
          </li>
        </ol>
      </nav>

      <div className="mb-8 flex items-center gap-3 rounded-[14px] border border-white/[0.08] bg-[#24242a] px-5 py-5 md:px-6 md:py-6">
        <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-magga-gold">
          <MessageCircle className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-magga-text">
            ความคิดเห็นของฉัน
          </h1>
          <p className="text-sm text-magga-text-secondary">
            {comments.length} ความคิดเห็น{hasMore ? "+" : ""}
          </p>
        </div>
      </div>

      {comments.length === 0 ? (
        <div className="py-12 text-center">
          <MessageCircle className="mx-auto mb-4 h-12 w-12 text-[#404040]" />
          <p className="text-[#a3a3a3]">ยังไม่มีความคิดเห็น</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {comments.map((comment) => (
            <Link
              key={comment.id}
              href={comment.manga ? `/${comment.manga.slug}` : "/"}
              className="flex gap-4 rounded-xl border border-white/[0.08] bg-[#24242a] p-4 text-inherit no-underline transition hover:border-amber-400/35 hover:bg-[#1b1b1b]"
            >
              {/* Manga cover */}
              {comment.manga && (
                <div className="relative h-[68px] w-[48px] shrink-0 overflow-hidden rounded">
                  <Image
                    src={comment.manga.coverImage}
                    alt={comment.manga.title}
                    fill
                    style={{ objectFit: "cover" }}
                    sizes="48px"
                  />
                </div>
              )}

              <div className="min-w-0 flex-1">
                {comment.manga && (
                  <p className="mb-0.5 text-xs text-magga-gold">
                    {comment.manga.title}
                    {comment.imageIndex !== null &&
                      ` • หน้า ${comment.imageIndex + 1}`}
                  </p>
                )}
                <p className="mb-2 line-clamp-3 break-words text-sm text-white/90">
                  {comment.content}
                </p>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#737373]">
                    {formatTime(comment.createdAt)}
                  </span>
                  {comment.voteScore !== 0 && (
                    <Chip
                      label={`${comment.voteScore > 0 ? "+" : ""}${comment.voteScore}`}
                      tone={comment.voteScore > 0 ? "emerald" : "danger"}
                      size="sm"
                      className="min-h-[20px] px-2 text-[0.75rem]"
                    />
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {hasMore && (
        <div className="mt-6 flex justify-center">
          <MaggaGlassButton
            tone="neutral"
            material="tinted"
            size="md"
            onClick={() => void fetchComments(page + 1)}
            disabled={loadingMore}
            icon={
              loadingMore ? (
                <Spinner size={16} />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )
            }
            iconPosition="start"
            className="rounded-[10px]"
          >
            {loadingMore ? "กำลังโหลด..." : "โหลดเพิ่มเติม"}
          </MaggaGlassButton>
        </div>
      )}
    </div>
  );
}
