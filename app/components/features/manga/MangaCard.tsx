"use client";

import { memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { maggaTypography } from "@/lib/design-tokens";

// Minimal interface for MangaCard - only fields we actually use
export interface MangaWithDetails {
  id: string;
  slug: string;
  title: string;
  coverImage: string;
  viewCount: number;
  averageRating: number;
  tags: { id: string; name: string }[];
  category: { name: string } | null;
  authorName?: string | null;
}

interface MangaCardProps {
  manga: MangaWithDetails;
  priority?: boolean;
  imageSizes?: string;
}

const MangaCard = ({ manga, priority = false, imageSizes }: MangaCardProps) => {
  const formattedViews =
    manga.viewCount >= 1_000_000
      ? `${(manga.viewCount / 1_000_000).toFixed(1)}M`
      : manga.viewCount >= 1_000
        ? `${(manga.viewCount / 1_000).toFixed(1)}K`
        : manga.viewCount.toLocaleString("th-TH");

  return (
    <article className="group flex h-full flex-col transition-transform duration-200 ease-out hover:-translate-y-[3px]">
      {/* Cover Container (Tailspace 3:4 Aspect Ratio) */}
      <Link
        href={`/${manga.slug}`}
        prefetch={false}
        tabIndex={-1}
        aria-hidden="true"
        className="block no-underline"
      >
        <div className="manga-cover-wrap relative aspect-[3/4] cursor-pointer overflow-hidden rounded-[10px] border border-magga-border bg-magga-surface shadow-magga-card transition-[border-color,box-shadow] duration-[250ms] ease-out group-hover:border-magga-gold-border group-hover:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5),0_0_0_1px_rgba(217,119,6,0.35)] group-focus-within:border-magga-gold-border group-focus-within:ring-2 group-focus-within:ring-magga-gold-hover/60">
          <Image
            className="manga-cover-img object-cover transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
            src={manga.coverImage}
            alt=""
            fill
            sizes={
              imageSizes ??
              "(max-width: 639px) 46vw, (max-width: 1023px) 31vw, 290px"
            }
            priority={priority}
            fetchPriority={priority ? "high" : "auto"}
            placeholder="blur"
            blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIAAoDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAAAAUH/8QAIRAAAgIBAwUBAAAAAAAAAAAAAQIDBAAFERITISIxQVH/xAAVAQEBAAAAAAAAAAAAAAAAAAAAAf/EABcRAQEBAQAAAAAAAAAAAAAAAAEAETH/2gAMAwEAAhEDEEA/AM8t6vdmsWJTesSB5GOOTkjbJxR/R9nGMXCu/9k="
          />

          {/* Subtle bottom vignette to separate image edge */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121216]/45 via-transparent to-transparent" />

          {/* Frosted Glass Category Badge (Tailspace Style) */}
          {manga.category && (
            <div className="absolute top-2.5 right-2.5 z-[2]">
              <span className="inline-flex h-[28px] items-center rounded-[6px] border border-white/15 bg-[#121216]/85 px-2.5 text-[0.8rem] font-semibold tracking-[0.02em] text-magga-text shadow-[0_2px_8px_rgba(0,0,0,0.4)] backdrop-blur-md">
                {manga.category.name}
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Metadata Under Cover (Tailspace Anatomy) */}
      <div className="flex flex-col gap-[3px] px-0.5 pt-2 pb-1">
        {/* Title - Strictly 1 Line */}
        <Link
          href={`/${manga.slug}`}
          prefetch={false}
          className="block rounded no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
        >
          <h2
            className="manga-title-text truncate text-[0.94rem] font-semibold leading-[1.6] text-magga-text transition-colors duration-150 ease-out group-hover:text-white group-hover:underline group-hover:underline-offset-[3px]"
            style={{ minHeight: maggaTypography.cardTitleHeight }}
          >
            {manga.title}
          </h2>
        </Link>

        {/* Author Line - 1 Line, Clickable Filter */}
        <div
          className="flex items-center"
          style={{ minHeight: maggaTypography.cardAuthorHeight }}
        >
          {manga.authorName ? (
            <Link
              href={`/?author=${encodeURIComponent(manga.authorName)}`}
              prefetch={false}
              className="inline-flex min-h-[24px] max-w-full items-center rounded no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
            >
              <span className="block truncate text-[0.78rem] leading-[1.7] text-magga-text-secondary transition-colors duration-150 ease-out hover:text-magga-gold-hover hover:underline">
                {manga.authorName}
              </span>
            </Link>
          ) : (
            <span className="text-[0.78rem] italic leading-[1.7] text-magga-text-muted">
              ไม่ระบุผู้แต่ง
            </span>
          )}
        </div>

        {/* Stats Row */}
        <div
          className="mt-[1px] flex items-center gap-1.5 text-[0.75rem] text-magga-text-secondary tabular-nums"
          style={{ minHeight: maggaTypography.cardStatsHeight }}
        >
          {manga.averageRating > 0 && (
            <>
              <span className="inline-flex min-w-[2.75rem] items-center gap-1 font-medium text-magga-text">
                <Star
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 fill-magga-gold text-magga-gold"
                />
                <span>{manga.averageRating.toFixed(1)}</span>
              </span>
              <span aria-hidden="true" className="opacity-40">
                •
              </span>
            </>
          )}
          <span className="text-[0.75rem] text-magga-text-secondary">
            {`อ่านแล้ว ${formattedViews} ครั้ง`}
          </span>
        </div>
      </div>
    </article>
  );
};

export default memo(MangaCard);
