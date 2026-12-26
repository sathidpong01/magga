import { describe, expect, it } from "bun:test";
import { createPageMetadata, DEFAULT_OG_IMAGE } from "@/lib/metadata";

describe("createPageMetadata", () => {
  it("builds canonical, Open Graph, and Twitter metadata with default OG image", () => {
    const meta = createPageMetadata({
      title: "นโยบายความเป็นส่วนตัว - MAGGA",
      description: "รายละเอียดนโยบาย",
      path: "/privacy",
    });

    expect(meta.title).toBe("นโยบายความเป็นส่วนตัว - MAGGA");
    expect(meta.description).toBe("รายละเอียดนโยบาย");
    expect(meta.alternates?.canonical).toBe("/privacy");
    expect(meta.openGraph?.url).toBe("/privacy");
    expect(meta.openGraph?.siteName).toBe("MAGGA");
    expect(meta.openGraph?.images).toEqual([DEFAULT_OG_IMAGE]);
    expect(meta.twitter?.images).toEqual([DEFAULT_OG_IMAGE.url]);
    expect(meta.robots).toBeUndefined();
  });

  it("applies noindex robots directives when requested", () => {
    const meta = createPageMetadata({
      title: "หน้าส่วนตัว - MAGGA",
      description: "ส่วนตัว",
      path: "/private",
      noIndex: true,
    });

    expect(meta.robots).toEqual({ index: false, follow: false });
  });
});
