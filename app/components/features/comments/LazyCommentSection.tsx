"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { MaggaGlassButton } from "@/app/components/ui/primitives";
import CommentSectionPlaceholder, {
  commentSectionClassName,
} from "./CommentSectionPlaceholder";

const CommentSection = dynamic(() => import("./CommentSection"), {
  loading: () => <CommentSectionPlaceholder />,
});

function CommentBoundary(props: {
  mangaId: string;
  imageIndex?: number | null;
  title?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (active || !host.current) return;
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActive(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [active]);

  return (
    <div
      ref={host}
      className={`${commentSectionClassName} text-magga-text-secondary`}
    >
      {active ? (
        <CommentSection {...props} />
      ) : (
        <div className="relative">
          <div aria-hidden="true">
            <CommentSectionPlaceholder />
          </div>
          <MaggaGlassButton
            tone="neutral"
            material="tinted"
            size="md"
            onClick={() => setActive(true)}
            className="absolute top-0 left-0 min-h-[44px] rounded-[10px] bg-[#141416] text-magga-text hover:bg-[#1e1e22]"
          >
            โหลดความคิดเห็น
          </MaggaGlassButton>
        </div>
      )}
    </div>
  );
}

export default function LazyCommentSection(props: {
  mangaId: string;
  imageIndex?: number | null;
  title?: string;
}) {
  return (
    <CommentBoundary
      key={`${props.mangaId}:${props.imageIndex ?? "all"}`}
      {...props}
    />
  );
}
