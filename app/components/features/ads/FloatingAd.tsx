"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Portal } from "@/app/components/ui/primitives";
import { hasAdSessionFlag, setAdSessionFlag } from "@/lib/ad-session-state";
import { useAdTracking } from "./useAdTracking";
import { advertisementNavigation } from "./adNavigation";
import { adDeviceClass } from "@/lib/advertisements";
import { cn } from "@/lib/cn";

interface FloatingAdProps {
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

export default function FloatingAd({ ad }: FloatingAdProps) {
  const tracking = useAdTracking(ad.id);
  const navigation = advertisementNavigation(ad, tracking.onClick);
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const dismissed = hasAdSessionFlag(`ad_dismissed_${ad.id}`);
    if (dismissed) {
      setIsDismissed(true);
      return;
    }

    const timer = setTimeout(() => setIsVisible(true), 2000);
    return () => clearTimeout(timer);
  }, [ad.id]);

  const handleDismiss = () => {
    setAdSessionFlag(`ad_dismissed_${ad.id}`);
    setIsVisible(false);
    setIsDismissed(true);
  };

  if (isDismissed || !isVisible) return null;

  const imageAlt = ad.title ? `โฆษณา: ${ad.title}` : "โฆษณา";
  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={ad.imageUrl}
      ref={tracking.imageRef}
      onLoad={tracking.onLoad}
      decoding="async"
      alt={imageAlt}
      className="block h-auto w-full"
    />
  );

  return (
    <Portal>
      <div
        className={cn(
          "fixed right-5 bottom-5 z-[1000] max-w-[200px] overflow-hidden rounded-lg border border-white/10 bg-[#1e1e22] shadow-[0_10px_40px_rgba(0,0,0,0.5)] animate-slide-up",
          adDeviceClass(ad.targetDevice)
        )}
      >
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="ปิด"
          className="absolute top-1 right-1 z-10 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/75"
        >
          <X className="h-4 w-4" />
        </button>

        {navigation.href ? (
          <a
            {...navigation}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`เปิดโฆษณา: ${ad.title || ad.id}`}
            className="block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b]"
          >
            {image}
          </a>
        ) : (
          <div className="block">{image}</div>
        )}
      </div>
    </Portal>
  );
}
