"use client";

import { Skeleton } from "@/app/components/ui/primitives";

// Match the initial guest form, including wrapped controls on narrow phones.
export const commentSectionClassName = "min-h-[584px] max-[359px]:min-h-[684px]";

export const commentSectionSx = {
  minHeight: 584,
  "@media (max-width:359.95px)": { minHeight: 684 },
} as const;

export default function CommentSectionPlaceholder() {
  return (
    <div
      aria-label="กำลังโหลดความคิดเห็น"
      role="status"
      className={commentSectionClassName}
    >
      <Skeleton
        variant="rectangular"
        width="55%"
        height={42}
        className="mb-6 animate-none bg-[#1e1e22]"
      />
      <div className="flex gap-3">
        <Skeleton
          variant="circular"
          width={40}
          height={40}
          className="hidden shrink-0 animate-none sm:block"
        />
        <div className="min-w-0 flex-1">
          <Skeleton variant="rectangular" height={44} className="mb-2 animate-none" />
          <Skeleton variant="rectangular" height={44} className="mb-2 animate-none" />
          <Skeleton
            variant="rounded"
            height={220}
            className="animate-none rounded-lg bg-[#1e1e22]"
          />
          <Skeleton variant="rectangular" height={42} className="mt-2 animate-none" />
        </div>
      </div>
    </div>
  );
}
