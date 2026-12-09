"use client";

import { useAdTracking } from "./useAdTracking";
import { advertisementNavigation } from "./adNavigation";
import { cn } from "@/lib/cn";

interface AdCardProps {
  ad: {
    id: string;
    type: string;
    title: string;
    imageUrl: string;
    linkUrl?: string | null;
    linkUrls?: string[] | null;
    content?: string | null;
  };
}

export default function AdCard({ ad }: AdCardProps) {
  const tracking = useAdTracking(ad.id);
  const navigation = advertisementNavigation(ad, tracking.onClick);
  const imageAlt = ad.title ? `โฆษณา: ${ad.title}` : "โฆษณา";
  const content = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={ad.imageUrl}
      ref={tracking.imageRef}
      onLoad={tracking.onLoad}
      loading="lazy"
      decoding="async"
      alt={imageAlt}
      className="absolute inset-0 block h-full w-full object-cover"
    />
  );

  const surfaceClass = cn(
    "relative block aspect-[2/3] overflow-hidden rounded-lg border border-white/[0.05] bg-[#171717] transition-transform duration-300",
    navigation.href
      ? "cursor-pointer hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b]"
      : "cursor-default"
  );

  return navigation.href ? (
    <a
      {...navigation}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`เปิดโฆษณา: ${ad.title || ad.id}`}
      className={surfaceClass}
    >
      {content}
    </a>
  ) : (
    <div className={surfaceClass}>{content}</div>
  );
}
