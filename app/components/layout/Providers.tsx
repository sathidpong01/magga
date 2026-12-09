"use client";

import { ToastProvider } from "@/app/contexts/ToastContext";
import { AdsProvider } from "@/app/components/features/ads";

type Props = {
  children?: React.ReactNode;
  initialAds?: import("@/app/components/features/ads/AdsProvider").Ad[];
};

export const Providers = ({ children, initialAds }: Props) => {
  return (
    <ToastProvider>
      <AdsProvider initialAds={initialAds}>{children}</AdsProvider>
    </ToastProvider>
  );
};
