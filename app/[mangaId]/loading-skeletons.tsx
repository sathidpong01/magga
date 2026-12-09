"use client";

import { Skeleton } from "@/app/components/ui/primitives";
import { maggaLayout } from "@/lib/design-tokens";
import type { MangaPageRecord } from "@/lib/manga-pages";
import CommentSectionPlaceholder from "@/app/components/features/comments/CommentSectionPlaceholder";

export function MangaReaderSkeleton({ pages }: { pages?: MangaPageRecord[] }) {
  return (
    <div className="flex flex-col items-center gap-2 sm:gap-3">
      {(pages?.length ? pages : [undefined, undefined, undefined]).map((page, index) => (
        <Skeleton
          key={index}
          variant="rectangular"
          className="w-full max-w-none rounded-none bg-[#1e1e22] lg:max-w-[1000px]"
          style={{
            height: "auto",
            aspectRatio:
              page?.width && page?.height
                ? `${page.width} / ${page.height}`
                : maggaLayout.reader.aspectRatio,
          }}
        />
      ))}
    </div>
  );
}

export function CommentSectionSkeleton() {
  return <CommentSectionPlaceholder />;
}
