"use client";

import { memo } from "react";
import Image from "next/image";
import Link from "next/link";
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
  return (
    <div className="group flex h-full flex-col transition-transform duration-200 ease-out hover:-translate-y-[3px]">
      {/* Cover Container (Tailspace 3:4 Aspect Ratio) */}
      <Link
        href={`/${manga.slug}`}
        prefetch={false}
        className="block no-underline"
      >
        <div className="manga-cover-wrap relative aspect-[3/4] cursor-pointer overflow-hidden rounded-[10px] border border-white/[0.08] bg-[#1e1e22] shadow-[0_4px_12px_rgba(0,0,0,0.3)] transition-[border-color,box-shadow] duration-[250ms] ease-out group-hover:border-[#d97706]/35 group-hover:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5),0_0_0_1px_rgba(217,119,6,0.35)]">
          <Image
            className="manga-cover-img object-cover transition-transform duration-[400ms] ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:scale-[1.03]"
            src={manga.coverImage}
            alt={`Cover of ${manga.title}`}
            fill
            sizes={imageSizes ?? "(max-width: 600px) 45vw, (max-width: 960px) 30vw, 20vw"}
            priority={priority}
            fetchPriority={priority ? "high" : "auto"}
            placeholder="blur"
            blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIAAoDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAAAAUH/8QAIRAAAgIBAwUBAAAAAAAAAAAAAQIDBAAFERITISIxQVH/xAAVAQEBAAAAAAAAAAAAAAAAAAAAAf/EABcRAQEBAQAAAAAAAAAAAAAAAAEAETH/2gAMAwEAAhEDEEA/AM8t6vdmsWJTesSB5GOOTkjbJxR/R9nGMXCu/9k="
          />

          {/* Subtle bottom vignette to separate image edge */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121216]/40 via-transparent to-transparent" />

          {/* Frosted Glass Category Badge (Tailspace Style) */}
          {manga.category && (
            <div className="absolute top-2.5 right-2.5 z-[2]">
              <span className="inline-flex h-[28px] items-center rounded-[6px] border border-white/15 bg-[#121216]/85 px-2.5 text-[0.8rem] font-semibold tracking-[0.03em] text-[#f4f4f5] shadow-[0_2px_8px_rgba(0,0,0,0.4)] backdrop-blur-md">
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
          className="block no-underline"
        >
          <h2
            className="manga-title-text truncate text-[0.92rem] font-medium leading-[1.75] text-magga-text transition-colors duration-150 ease-out group-hover:text-white group-hover:underline group-hover:underline-offset-[3px]"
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
              className="inline-block max-w-full no-underline"
            >
              <span className="block truncate text-[0.78rem] leading-[1.75] text-magga-text-secondary transition-colors duration-150 ease-out hover:text-magga-gold-hover hover:underline">
                {manga.authorName}
              </span>
            </Link>
          ) : (
            <span className="text-[0.78rem] italic leading-[1.75] text-magga-text-secondary">
              ไม่ระบุผู้แต่ง
            </span>
          )}
        </div>

        {/* Stats Row */}
        <div
          className="mt-[1px] flex items-center gap-1.5 text-[0.75rem] text-magga-text-secondary"
          style={{ minHeight: maggaTypography.cardStatsHeight }}
        >
          {manga.averageRating > 0 && (
            <>
              <span className="flex items-center gap-1 font-medium text-magga-text">
                <span className="text-[0.8rem] text-magga-gold">⭐</span>{" "}
                {manga.averageRating.toFixed(1)}
              </span>
              <span className="opacity-40">•</span>
            </>
          )}
          <span className="text-[0.75rem] text-magga-text-secondary">
            {manga.viewCount >= 1000000
              ? `${(manga.viewCount / 1000000).toFixed(1)}M`
              : manga.viewCount >= 1000
              ? `${(manga.viewCount / 1000).toFixed(1)}K`
              : manga.viewCount}{" "}
            Views
          </span>
        </div>
      </div>
    </div>
  );
};

export default memo(MangaCard);
