"use client";

import Link from "next/link";
import { ExternalLink, Globe, X } from "lucide-react";
import { TelegramBrandIcon, XBrandIcon } from "@/app/components/ui/icons";
import { MaggaGlassButton } from "@/app/components/ui/primitives";
import { type AuthorProfile } from "@/lib/manga-list";
import { cn } from "@/lib/cn";

interface AuthorHeaderCardProps {
  author: AuthorProfile;
}

// Helper to determine social platform styling and clean display label
function getSocialPlatformInfo(url: string, rawLabel?: string) {
  const lowerUrl = url.toLowerCase();

  // Patreon
  if (lowerUrl.includes("patreon.com")) {
    const handle =
      url.split("patreon.com/")[1]?.split(/[?#/]/)[0] || rawLabel || "Patreon";
    return {
      name: "Patreon",
      label: handle,
      pillClass:
        "border-red-500/45 bg-red-500/[0.08] text-red-300 hover:bg-red-500/[0.16]",
      type: "patreon" as const,
    };
  }

  // X / Twitter
  if (lowerUrl.includes("twitter.com") || lowerUrl.includes("x.com")) {
    const domain = lowerUrl.includes("x.com") ? "x.com" : "twitter.com";
    const handle = url.split(`${domain}/`)[1]?.split(/[?#/]/)[0];
    const displayLabel = handle ? `x.com/${handle}` : rawLabel || "X (Twitter)";
    return {
      name: "X",
      label: displayLabel,
      pillClass:
        "border-sky-400/35 bg-sky-400/[0.06] text-sky-100 hover:bg-sky-400/[0.14]",
      type: "x" as const,
    };
  }

  // Telegram
  if (lowerUrl.includes("t.me") || lowerUrl.includes("telegram.me")) {
    const handle = url.split("t.me/")[1]?.split(/[?#/]/)[0];
    const displayLabel = handle ? `t.me/${handle}` : rawLabel || "Telegram";
    return {
      name: "Telegram",
      label: displayLabel,
      pillClass:
        "border-sky-400/35 bg-sky-400/[0.06] text-sky-200 hover:bg-sky-400/[0.14]",
      type: "telegram" as const,
    };
  }

  // Pixiv / Fanbox
  if (lowerUrl.includes("pixiv.net") || lowerUrl.includes("fanbox.cc")) {
    return {
      name: "Pixiv",
      label: rawLabel || "Pixiv",
      pillClass:
        "border-blue-500/40 bg-blue-500/[0.08] text-blue-300 hover:bg-blue-500/[0.16]",
      type: "pixiv" as const,
    };
  }

  // Default / Website
  return {
    name: "Website",
    label:
      rawLabel ||
      url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0] ||
      "Website",
    pillClass:
      "border-amber-500/35 bg-amber-500/[0.06] text-amber-200 hover:bg-amber-500/[0.14]",
    type: "website" as const,
  };
}

// Custom SVG Icons for authentic Tailspace look
function PatreonIcon() {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="15" cy="8.5" r="5.5" fill="#f87171" />
      <rect x="4" y="3" width="3.5" height="18" rx="1.5" fill="#f87171" />
    </svg>
  );
}

function PixivIcon() {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path
        fill="#60a5fa"
        d="M5.5 3C4.1 3 3 4.1 3 5.5v13C3 19.9 4.1 21 5.5 21h13c1.4 0 2.5-1.1 2.5-2.5v-13C21 4.1 19.9 3 18.5 3h-13zm6.2 3.8c2.8 0 4.7 1.8 4.7 4.3 0 2.6-2 4.4-4.8 4.4h-2.3v3.7H7.1V6.8h4.6zm-.2 2.3h-2.2v4.1h2.2c1.4 0 2.4-.8 2.4-2s-1-2.1-2.4-2.1z"
      />
    </svg>
  );
}

export default function AuthorHeaderCard({ author }: AuthorHeaderCardProps) {
  // Collect all valid social pills
  const socialPills: Array<{
    url: string;
    info: ReturnType<typeof getSocialPlatformInfo>;
  }> = [];

  if (author.socialLinks && author.socialLinks.length > 0) {
    for (const link of author.socialLinks) {
      if (link.url) {
        socialPills.push({
          url: link.url,
          info: getSocialPlatformInfo(link.url, link.label),
        });
      }
    }
  }

  // If profileUrl exists and isn't already included in socialPills, add it
  if (
    author.profileUrl &&
    !socialPills.some((p) => p.url === author.profileUrl)
  ) {
    socialPills.unshift({
      url: author.profileUrl,
      info: getSocialPlatformInfo(author.profileUrl, "Profile"),
    });
  }

  return (
    <div className="mb-7">
      {/* Breadcrumbs matching Tailspace: Home > Browse > Frank Motta */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2 text-[0.88rem]">
        <Link
          href="/"
          className="inline-flex items-center font-medium text-magga-gold-hover no-underline hover:underline"
        >
          หน้าแรก
        </Link>
        <span className="select-none text-[0.85rem] text-magga-text-muted">
          &gt;
        </span>
        <span className="text-[0.88rem] font-normal text-magga-text-secondary">
          ผู้แต่ง
        </span>
        <span className="select-none text-[0.85rem] text-magga-text-muted">
          &gt;
        </span>
        <span className="text-[0.88rem] font-medium text-magga-text">
          {author.name}
        </span>
      </div>

      {/* Hero Author Card */}
      <div className="relative rounded-[14px] border border-white/[0.08] bg-[#17181c] p-5 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4)] transition-colors duration-200 hover:border-white/[0.12] sm:p-6">
        {/* Top Row: Author Name + Badge + Clear Filter Button */}
        <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[1.6rem] font-bold leading-[1.75] text-white sm:text-[2rem]">
              {author.name}
            </h1>

            {/* Pill Badge beside name */}
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-0.5 text-[0.78rem] font-medium tracking-[0.01em]",
                author.hasAuthorRecord
                  ? "border-amber-500/40 bg-amber-500/[0.08] text-amber-400"
                  : "border-emerald-500/40 bg-emerald-500/[0.08] text-emerald-400"
              )}
            >
              {author.hasAuthorRecord
                ? "นักวาด / ผู้แต่งแนะนำ"
                : "นักวาด / ผู้แต่ง"}
            </span>
          </div>

          {/* Dismiss / Clear Filter Button */}
          <MaggaGlassButton
            asChild
            tone="neutral"
            size="sm"
            icon={<X className="h-4 w-4" />}
            iconPosition="start"
            className="rounded-full border-white/[0.08] bg-white/[0.05] px-3.5 text-[0.8rem] font-medium text-magga-text-secondary hover:border-white/20 hover:bg-white/10 hover:text-white"
          >
            <Link href="/" className="no-underline">
              แสดงผลงานทั้งหมด
            </Link>
          </MaggaGlassButton>
        </div>

        {/* Subtitle Row: X comics · Maintained by moderators */}
        <p
          className={cn(
            "mt-2 flex items-center gap-1.5 text-[0.88rem] text-magga-text-secondary",
            socialPills.length > 0 ? "mb-4" : "mb-0"
          )}
        >
          <span>{author.mangaCount} ผลงาน</span>
          <span>·</span>
          <span>อัปเดตโดยผู้ดูแลระบบ</span>
        </p>

        {/* Social Link Pills Row */}
        {socialPills.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            {socialPills.map((pill, idx) => (
              <a
                key={idx}
                href={pill.url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[0.82rem] font-medium no-underline transition duration-150 hover:-translate-y-[1px] hover:shadow-[0_2px_8px_rgba(0,0,0,0.3)]",
                  pill.info.pillClass
                )}
              >
                {pill.info.type === "patreon" && <PatreonIcon />}
                {pill.info.type === "x" && (
                  <XBrandIcon className="h-[15px] w-[15px] text-sky-100" />
                )}
                {pill.info.type === "telegram" && (
                  <TelegramBrandIcon className="h-4 w-4 text-sky-400" />
                )}
                {pill.info.type === "pixiv" && <PixivIcon />}
                {pill.info.type === "website" && (
                  <Globe aria-hidden="true" className="h-[15px] w-[15px] text-amber-200" />
                )}

                <span>{pill.info.label}</span>
                <ExternalLink aria-hidden="true" className="-ml-0.5 h-3 w-3 opacity-60" />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
