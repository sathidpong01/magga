import type { Metadata } from "next";

export const DEFAULT_OG_IMAGE = {
  url: "/android-chrome-512x512.png",
  width: 512,
  height: 512,
  alt: "MAGGA",
};

export interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  robots?: Metadata["robots"];
}

export function createPageMetadata({
  title,
  description,
  path,
  noIndex = false,
  robots,
}: PageMetadataOptions): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(robots ? { robots } : noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title,
      description,
      url: path,
      siteName: "MAGGA",
      locale: "th_TH",
      type: "website",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}
