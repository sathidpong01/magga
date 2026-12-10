import { describe, expect, it, mock } from "bun:test";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parse } from "node-html-parser";

mock.module("@/app/components/ui/primitives/Portal", () => ({
  Portal: ({ children }: { children: ReactNode }) => children,
}));

const { HistoryDialog } = await import(
  "@/app/components/dashboard/MangaViewHistory"
);

describe("HistoryDialog", () => {
  it("renders GlassTabs segmented period selector instead of a select dropdown", () => {
    const html = renderToStaticMarkup(
      <HistoryDialog
        id="10000000-0000-4000-8000-000000000001"
        title="Test Manga Title"
        close={() => {}}
      />
    );
    const root = parse(html);

    expect(root.querySelector("select")).toBeNull();
    const radioGroup = root.querySelector('[role="radiogroup"][aria-label="ช่วงเวลา"]');
    expect(radioGroup).not.toBeNull();

    const radios = radioGroup?.querySelectorAll('[role="radio"]') ?? [];
    expect(radios).toHaveLength(6);
    const labels = radios.map((radio) => radio.textContent.trim());
    expect(labels).toEqual(["วันนี้", "7 วัน", "30 วัน", "90 วัน", "1 ปี", "ทั้งหมด"]);

    expect(root.querySelector('button[aria-label="ปิดสถิติยอดอ่าน"]')).not.toBeNull();
    expect(html).toContain("สถิติยอดอ่าน");
    expect(html).toContain("Test Manga Title");
    expect(html).toContain("กำลังโหลดสถิติ");
  });
});
