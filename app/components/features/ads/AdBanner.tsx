"use client";

import { useAdTracking } from "./useAdTracking";
import { advertisementNavigation } from "./adNavigation";
import { adDeviceClass } from "@/lib/advertisements";
import { cn } from "@/lib/cn";

interface AdBannerProps {
  fillArea?: boolean;
  priority?: boolean;
  ad: {
    id: string;
    type: string;
    title: string;
    imageUrl: string;
    linkUrl?: string | null;
    linkUrls?: string[] | null;
    content?: string | null;
    targetDevice?: string;
  };
}

export default function AdBanner({ ad, fillArea = false, priority = false }: AdBannerProps) {
  const tracking = useAdTracking(ad.id);
  const navigation = advertisementNavigation(ad, tracking.onClick);
  const imageAlt = ad.title ? `โฆษณา: ${ad.title}` : "โฆษณา";
  const content = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={ad.imageUrl}
        ref={tracking.imageRef}
        onLoad={tracking.onLoad}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        alt={imageAlt}
        className={cn(
          "absolute inset-0 block h-full w-full",
          fillArea ? "object-cover" : "max-h-[90px] object-contain"
        )}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 left-1.5 z-[1] rounded bg-[#141416]/80 px-1.5 py-0.5 text-[10px] font-medium leading-none text-[#a1a1aa]"
      >
        โฆษณา
      </span>
    </>
  );

  const surfaceClass = cn(
    "relative w-full overflow-hidden bg-transparent transition-opacity duration-200",
    fillArea ? "aspect-[3/1] rounded-none" : "h-[64px] rounded-lg sm:h-[90px]",
    adDeviceClass(ad.targetDevice),
    navigation.href
      ? "cursor-pointer hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b]"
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
