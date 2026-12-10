import { describe, expect, it } from "bun:test";
import {
  buildMorphSegments,
  buildSmoothSegments,
  buildYAxisTicks,
  computeTooltipAnchor,
  formatChartDate,
  formatPointRangeLabel,
  interpolateSeries,
  nearestPointIndex,
  projectChartPoints,
  sampleSeriesY,
  selectXAxisIndices,
  type ChartBox,
} from "@/app/components/dashboard/view-history-chart";
import type { ViewPoint } from "@/lib/view-history";

const box: ChartBox = {
  width: 640,
  height: 220,
  padTop: 16,
  padRight: 16,
  padBottom: 14,
  padLeft: 44,
};

describe("buildYAxisTicks", () => {
  it("handles zero and small values with clean integer ticks", () => {
    expect(buildYAxisTicks(0)).toEqual({ max: 1, ticks: [0, 1] });
    expect(buildYAxisTicks(1)).toEqual({ max: 1, ticks: [0, 1] });
    const small = buildYAxisTicks(3);
    expect(small.max).toBeGreaterThanOrEqual(3);
    expect(small.ticks[0]).toBe(0);
    expect(small.ticks.at(-1)).toBe(small.max);
    expect(small.ticks.every((tick) => Number.isInteger(tick))).toBe(true);
  });

  it("rounds mid and large values to clean grid ceilings", () => {
    expect(buildYAxisTicks(58)).toEqual({
      max: 60,
      ticks: [0, 15, 30, 45, 60],
    });
    const large = buildYAxisTicks(1240);
    expect(large.max).toBeGreaterThanOrEqual(1240);
    expect(large.ticks[0]).toBe(0);
    expect(large.ticks.at(-1)).toBe(large.max);
    expect(large.ticks.length).toBeGreaterThanOrEqual(3);
    expect(large.ticks.length).toBeLessThanOrEqual(5);
  });
});

describe("projectChartPoints", () => {
  it("returns empty array for no points", () => {
    expect(projectChartPoints([], box, 10)).toEqual([]);
  });

  it("centers a single point horizontally without NaN", () => {
    const projected = projectChartPoints(
      [{ date: "2026-12-10", views: 5 }],
      box,
      10
    );
    expect(projected).toHaveLength(1);
    expect(projected[0].x).toBe(box.padLeft + (box.width - box.padLeft - box.padRight) / 2);
    expect(Number.isFinite(projected[0].y)).toBe(true);
  });

  it("maps recorded zero to baseline and null gaps to y=null", () => {
    const points: ViewPoint[] = [
      { date: "2026-12-08", views: 0 },
      { date: "2026-12-09", views: null },
      { date: "2026-12-10", views: 10 },
    ];
    const projected = projectChartPoints(points, box, 10);
    expect(projected[0].y).toBe(box.height - box.padBottom);
    expect(projected[1].y).toBeNull();
    expect(projected[2].y).toBe(box.padTop);
    expect(projected.every((p) => Number.isFinite(p.x))).toBe(true);
  });

  it("handles all-null datasets without NaN", () => {
    const projected = projectChartPoints(
      [
        { date: "2026-12-09", views: null },
        { date: "2026-12-10", views: null },
      ],
      box,
      1
    );
    expect(projected.every((p) => p.y === null && Number.isFinite(p.x))).toBe(true);
  });
});

describe("buildSmoothSegments", () => {
  it("splits around null gaps without bridging unknown days", () => {
    const points: ViewPoint[] = [4, 0, null, 7, 2].map((views, index) => ({
      date: `2026-12-0${index + 1}`,
      views,
    }));
    const projected = projectChartPoints(points, box, 10);
    const segments = buildSmoothSegments(projected, box.height - box.padBottom);
    expect(segments).toHaveLength(2);
    expect(segments[0].pointCount).toBe(2);
    expect(segments[1].pointCount).toBe(2);
    expect(segments[0].line).toContain(" C");
    expect(segments[1].line).toContain(" C");
    expect(segments[0].area).toEndWith(" Z");
  });

  it("emits a valid single-point segment without NaN", () => {
    const projected = projectChartPoints(
      [
        { date: "2026-12-08", views: null },
        { date: "2026-12-09", views: 6 },
        { date: "2026-12-10", views: null },
      ],
      box,
      10
    );
    const segments = buildSmoothSegments(projected, box.height - box.padBottom);
    expect(segments).toHaveLength(1);
    expect(segments[0].pointCount).toBe(1);
    expect(segments[0].line.startsWith("M")).toBe(true);
    expect(segments[0].line).not.toContain("NaN");
  });
});

describe("series sampling and morph interpolation", () => {
  it("resamples variable-length series onto a uniform grid and interpolates cleanly", () => {
    const seven: ViewPoint[] = [57, 58, 29, 18, 23, 25, 25].map((views, i) => ({
      date: `2026-12-0${i + 4}`,
      views,
    }));
    const thirty: ViewPoint[] = Array.from({ length: 30 }, (_, i) => ({
      date: `2026-11-${String(i + 1).padStart(2, "0")}`,
      views: i < 5 ? null : (i * 3) % 40,
    }));

    const from = sampleSeriesY(seven, 60, 64);
    const to = sampleSeriesY(thirty, 40, 64);
    expect(from).toHaveLength(64);
    expect(to).toHaveLength(64);

    expect(interpolateSeries(from, to, 0)).toEqual(from);
    expect(interpolateSeries(from, to, 1)).toEqual(to);

    const mid = interpolateSeries(from, to, 0.5);
    expect(mid).toHaveLength(64);
    expect(mid.every((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 1))).toBe(true);

    const morphSegments = buildMorphSegments(mid, box);
    expect(morphSegments.length).toBeGreaterThan(0);
    expect(morphSegments.every((s) => !s.line.includes("NaN"))).toBe(true);
  });

  it("fades null <-> non-null transitions cleanly", () => {
    const from: (number | null)[] = [null, 0.8, null];
    const to: (number | null)[] = [0.6, null, null];
    expect(interpolateSeries(from, to, 0.5)).toEqual([0.3, 0.4, null]);
    expect(interpolateSeries(from, to, 1)).toEqual([0.6, null, null]);
  });
});

describe("nearestPointIndex & selectXAxisIndices", () => {
  it("finds closest point including gap points and clamps out-of-bounds pointers", () => {
    expect(nearestPointIndex([], 100)).toBeNull();
    const projected = projectChartPoints(
      [
        { date: "2026-12-08", views: 5 },
        { date: "2026-12-09", views: null },
        { date: "2026-12-10", views: 12 },
      ],
      box,
      15
    );
    expect(nearestPointIndex(projected, 0)).toBe(0);
    expect(nearestPointIndex(projected, projected[1].x + 2)).toBe(1);
    expect(nearestPointIndex(projected, box.width + 50)).toBe(2);
  });

  it("selects bounded X-axis tick indices always including first and last", () => {
    expect(selectXAxisIndices(0, 5)).toEqual([]);
    expect(selectXAxisIndices(1, 5)).toEqual([0]);
    expect(selectXAxisIndices(2, 5)).toEqual([0, 1]);
    const ticks = selectXAxisIndices(30, 5);
    expect(ticks[0]).toBe(0);
    expect(ticks.at(-1)).toBe(29);
    expect(ticks.length).toBeLessThanOrEqual(5);
    expect(new Set(ticks).size).toBe(ticks.length);
  });
});

describe("date formatting & tooltip anchor clamping", () => {
  it("formats hourly, single-day, and multi-day bucket labels", () => {
    const hourly = formatPointRangeLabel(
      { date: "2026-12-10T14:00:00+07:00", views: 8 },
      true,
      1
    );
    expect(hourly).toContain("14:00");
    expect(hourly).toContain("น.");

    const single = formatPointRangeLabel(
      { date: "2026-12-05", views: 58 },
      false,
      1
    );
    expect(single).toBe(formatChartDate("2026-12-05", false));

    const bucket = formatPointRangeLabel(
      { date: "2026-12-04", views: 120 },
      false,
      3
    );
    expect(bucket).toBe(
      `${formatChartDate("2026-12-04", false)} – ${formatChartDate("2026-12-06", false)}`
    );

    const clampedBucket = formatPointRangeLabel(
      { date: "2026-12-09", views: 45 },
      false,
      3,
      "2026-12-10"
    );
    expect(clampedBucket).toBe(
      `${formatChartDate("2026-12-09", false)} – ${formatChartDate("2026-12-10", false)}`
    );

    const singleDayTrailingBucket = formatPointRangeLabel(
      { date: "2026-12-10", views: 12 },
      false,
      3,
      "2026-12-10"
    );
    expect(singleDayTrailingBucket).toBe(formatChartDate("2026-12-10", false));
  });

  it("clamps tooltip left position inside narrow and wide containers", () => {
    const leftEdge = computeTooltipAnchor(12, 320, 200);
    expect(leftEdge.left).toBeGreaterThanOrEqual(8);
    expect(leftEdge.left + 200).toBeLessThanOrEqual(312);

    const rightEdge = computeTooltipAnchor(310, 320, 200);
    expect(rightEdge.align).toBe("right");
    expect(rightEdge.left).toBeGreaterThanOrEqual(8);
    expect(rightEdge.left + 200).toBeLessThanOrEqual(312);
  });
});
