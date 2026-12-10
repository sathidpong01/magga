import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { parse } from "node-html-parser";
import ViewHistoryInteractiveChart from "@/app/components/dashboard/ViewHistoryInteractiveChart";
import type { ViewHistory } from "@/lib/view-history";

const sampleHistory: ViewHistory = {
  from: "2026-12-04",
  to: "2026-12-10",
  startedAt: "2026-11-12T00:00:00Z",
  baselineViews: 0,
  bucketDays: 1,
  hourly: false,
  total: 235,
  peak: { date: "2026-12-05", views: 58 },
  points: [
    { date: "2026-12-04", views: 57 },
    { date: "2026-12-05", views: 58 },
    { date: "2026-12-06", views: 29 },
    { date: "2026-12-07", views: 18 },
    { date: "2026-12-08", views: 23 },
    { date: "2026-12-09", views: 25 },
    { date: "2026-12-10", views: 25 },
  ],
};

describe("ViewHistoryInteractiveChart", () => {
  it("renders a true-aspect SVG with Y-axis ticks, X-axis dates, keyboard focus, and live region", () => {
    const html = renderToStaticMarkup(
      <ViewHistoryInteractiveChart data={sampleHistory} />
    );
    const root = parse(html);
    const svg = root.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("preserveAspectRatio")).not.toBe("none");

    const focusable = root.querySelector('[tabindex="0"]');
    expect(focusable).not.toBeNull();
    expect(root.querySelector('[aria-live="polite"]')).not.toBeNull();

    // Y-axis ticks up to 60 and X-axis first/last date labels
    expect(html).toContain("60");
    expect(html).toContain("0");
    expect(html).toContain("4 ธ.ค. 69");
    expect(html).toContain("10 ธ.ค. 69");

    // Strict No Purple Policy
    const lower = html.toLowerCase();
    expect(lower).not.toContain("#8b5cf6");
    expect(lower).not.toContain("#7c3aed");
    expect(lower).not.toContain("#a78bfa");
    expect(lower).not.toContain("purple");
    expect(lower).not.toContain("violet");
  });

  it("splits paths across null gaps and tolerates single-point and all-null datasets", () => {
    const withGaps: ViewHistory = {
      ...sampleHistory,
      points: [
        { date: "2026-12-04", views: 10 },
        { date: "2026-12-05", views: 0 },
        { date: "2026-12-06", views: null },
        { date: "2026-12-07", views: 15 },
        { date: "2026-12-08", views: 8 },
      ],
    };
    const gapRoot = parse(
      renderToStaticMarkup(<ViewHistoryInteractiveChart data={withGaps} />)
    );
    expect(gapRoot.querySelectorAll('path[fill="none"]')).toHaveLength(2);
    expect(gapRoot.toString()).not.toContain("NaN");

    const singlePoint: ViewHistory = {
      ...sampleHistory,
      from: "2026-12-10",
      to: "2026-12-10",
      total: 12,
      peak: { date: "2026-12-10", views: 12 },
      points: [{ date: "2026-12-10", views: 12 }],
    };
    const singleHtml = renderToStaticMarkup(
      <ViewHistoryInteractiveChart data={singlePoint} />
    );
    expect(singleHtml).not.toContain("NaN");
    const singleRoot = parse(singleHtml);
    expect(singleRoot.querySelectorAll("circle").length).toBeGreaterThanOrEqual(1);
    expect(singleRoot.querySelector(".justify-center")).not.toBeNull();

    const allNull: ViewHistory = {
      ...sampleHistory,
      total: 0,
      peak: null,
      points: [
        { date: "2026-12-09", views: null },
        { date: "2026-12-10", views: null },
      ],
    };
    const nullHtml = renderToStaticMarkup(
      <ViewHistoryInteractiveChart data={allNull} />
    );
    expect(nullHtml).not.toContain("NaN");
    expect(parse(nullHtml).querySelectorAll('path[fill="none"]')).toHaveLength(0);
  });

  it("keeps the chart mounted while showing a subtle refreshing indicator", () => {
    const html = renderToStaticMarkup(
      <ViewHistoryInteractiveChart data={sampleHistory} isRefreshing />
    );
    const root = parse(html);
    expect(root.querySelector('[data-chart-refreshing="true"]')).not.toBeNull();
    expect(root.querySelector("svg")).not.toBeNull();
  });
});
