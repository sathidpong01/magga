"use client";

import { useEffect, useState } from "react";
import AdBanner from "./AdBanner";
import FloatingAd from "./FloatingAd";
import AdModal from "./AdModal";
import { useAds } from "./AdsProvider";
import { adDeviceClass } from "@/lib/advertisements";
import { cn } from "@/lib/cn";

interface AdContainerProps {
  placement: "header" | "footer" | "manga-end" | "floating" | "modal";
}

export default function AdContainer({ placement }: AdContainerProps) {
  const { getAdsByPlacement } = useAds();
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const placementAds = getAdsByPlacement(placement);
  const ads =
    placement === "floating" || placement === "modal"
      ? placementAds.filter(
          (ad) =>
            !ad.targetDevice ||
            ad.targetDevice === "all" ||
            ad.targetDevice === (mobile ? "mobile" : "desktop")
        )
      : placementAds;

  if (ads.length === 0) return null;

  if (placement === "floating") {
    return (
      <>
        {ads.map((ad) => (
          <FloatingAd key={ad.id} ad={ad} />
        ))}
      </>
    );
  }

  if (placement === "modal") {
    return (
      <>
        {ads.map((ad) => (
          <AdModal key={ad.id} ad={ad} />
        ))}
      </>
    );
  }

  return (
    <>
      {ads.map((ad) => (
        <div key={ad.id} className={cn("my-4", adDeviceClass(ad.targetDevice))}>
          <AdBanner
            ad={ad}
            priority={placement === "header"}
            fillArea={placement === "manga-end"}
          />
        </div>
      ))}
    </>
  );
}
