"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Modal } from "@/app/components/ui/primitives";
import { useAdTracking } from "./useAdTracking";
import { advertisementNavigation } from "./adNavigation";
import { hasAdSessionFlag, setAdSessionFlag } from "@/lib/ad-session-state";

interface AdModalProps {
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

export default function AdModal({ ad }: AdModalProps) {
  const tracking = useAdTracking(ad.id);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const shown = hasAdSessionFlag(`ad_modal_shown_${ad.id}`);
    if (shown) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleShow = () => {
      if (timer) return;
      timer = setTimeout(() => {
        setAdSessionFlag(`ad_modal_shown_${ad.id}`);
        setOpen(true);
      }, 1000);
    };

    let ageVerified = false;
    try {
      ageVerified = localStorage.getItem("isAgeVerified") === "true";
    } catch {
      ageVerified = false;
    }

    if (ageVerified) {
      scheduleShow();
      return () => {
        if (timer) clearTimeout(timer);
      };
    }

    const onVerified = () => {
      scheduleShow();
    };
    window.addEventListener("magga-age-verified", onVerified, { once: true });
    return () => {
      window.removeEventListener("magga-age-verified", onVerified);
      if (timer) clearTimeout(timer);
    };
  }, [ad.id]);

  const handleClose = () => setOpen(false);
  const handleClick = () => {
    tracking.onClick();
    setTimeout(handleClose, 0);
  };
  const navigation = advertisementNavigation(ad, handleClick);
  const imageAlt = ad.title ? `โฆษณา: ${ad.title}` : "โฆษณา";
  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={ad.imageUrl}
      ref={tracking.imageRef}
      onLoad={tracking.onLoad}
      decoding="async"
      alt={imageAlt}
      className="block max-h-[80vh] max-w-full"
    />
  );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      ariaLabel={imageAlt}
      maxWidth="sm"
      className="w-auto overflow-hidden rounded-lg border-0 bg-transparent shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]"
    >
      <div className="relative">
        <button
          type="button"
          onClick={handleClose}
          aria-label="ปิด"
          className="absolute top-2 right-2 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
        >
          <X className="h-5 w-5" />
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
    </Modal>
  );
}
