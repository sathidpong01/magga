"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { cn } from "@/lib/cn";
import { maggaColors } from "@/lib/design-tokens";
import type { ViewHistory } from "@/lib/view-history";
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
} from "./view-history-chart";

const CHART_HEIGHT = 220;
const DEFAULT_WIDTH = 640;
const MORPH_DURATION_MS = 320;
const SAMPLE_COUNT = 64;
const TOOLTIP_WIDTH = 200;

function formatAxisTick(value: number): string {
  if (value >= 1_000_000) {
    const scaled = value / 1_000_000;
    return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}M`;
  }
  if (value >= 10_000) {
    const scaled = value / 1_000;
    return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}k`;
  }
  return value.toLocaleString();
}

type MorphFrame = {
  samples: (number | null)[];
  yMax: number;
};

type MorphState = {
  key: string;
  frame: MorphFrame;
};

type SelectionState = {
  key: string;
  index: number;
};

export default function ViewHistoryInteractiveChart({
  data,
  isRefreshing = false,
}: {
  data: ViewHistory;
  isRefreshing?: boolean;
}) {
  const gradientId = useId();
  const glowId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(DEFAULT_WIDTH);
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [morphState, setMorphState] = useState<MorphState | null>(null);

  const rawMax = useMemo(
    () => Math.max(0, ...data.points.map((point) => point.views ?? 0)),
    [data.points]
  );
  const yScale = useMemo(() => buildYAxisTicks(rawMax), [rawMax]);
  const targetSamples = useMemo(
    () => sampleSeriesY(data.points, yScale.max, SAMPLE_COUNT),
    [data.points, yScale.max]
  );

  const currentFrameRef = useRef<MorphFrame | null>(null);
  const settledKeyRef = useRef<string | null>(null);

  const seriesKey = useMemo(
    () =>
      `${data.from}|${data.to}|${data.hourly ? "h" : data.bucketDays}|${data.total}|${data.points.length}|${data.points.map((p) => p.views ?? "n").join(",")}`,
    [data.bucketDays, data.from, data.hourly, data.points, data.to, data.total]
  );

  // Measure actual container width for true 1:1 SVG coordinates (round dots, crisp strokes)
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const measure = () => {
      const nextWidth = Math.round(node.getBoundingClientRect().width);
      if (nextWidth >= 100) {
        setContainerWidth(nextWidth);
      }
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      const width = Math.round(entries[0]?.contentRect.width ?? 0);
      if (width >= 100) {
        setContainerWidth(width);
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Smoothly morph SVG line, area fill, and Y-axis scale when switching datasets
  useEffect(() => {
    const targetFrame: MorphFrame = {
      samples: targetSamples,
      yMax: yScale.max,
    };
    const previous = currentFrameRef.current;

    if (!previous || settledKeyRef.current === seriesKey) {
      currentFrameRef.current = targetFrame;
      settledKeyRef.current = seriesKey;
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      currentFrameRef.current = targetFrame;
      settledKeyRef.current = seriesKey;
      return;
    }

    let rafId = 0;
    let startTime: number | null = null;
    const startFrame: MorphFrame = {
      samples: previous.samples,
      yMax: previous.yMax,
    };

    const step = (now: number) => {
      if (startTime === null) {
        startTime = now;
      }
      const rawT = Math.max(
        0,
        Math.min(1, (now - startTime) / MORPH_DURATION_MS)
      );
      const eased = 1 - (1 - rawT) ** 3;

      if (rawT >= 1) {
        currentFrameRef.current = targetFrame;
        settledKeyRef.current = seriesKey;
        setMorphState(null);
        return;
      }

      const nextFrame: MorphFrame = {
        samples: interpolateSeries(startFrame.samples, targetSamples, eased),
        yMax: startFrame.yMax + (yScale.max - startFrame.yMax) * eased,
      };
      currentFrameRef.current = nextFrame;
      setMorphState({ key: seriesKey, frame: nextFrame });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [seriesKey, targetSamples, yScale.max]);

  const box: ChartBox = useMemo(
    () => ({
      width: containerWidth,
      height: CHART_HEIGHT,
      padTop: 18,
      padRight: 16,
      padBottom: 14,
      padLeft: 44,
    }),
    [containerWidth]
  );

  const bottomY = box.height - box.padBottom;
  const plotHeight = Math.max(1, box.height - box.padTop - box.padBottom);

  const projected = useMemo(
    () => projectChartPoints(data.points, box, yScale.max),
    [data.points, box, yScale.max]
  );

  const settledSegments = useMemo(
    () => buildSmoothSegments(projected, bottomY),
    [projected, bottomY]
  );

  const morphFrame = morphState?.key === seriesKey ? morphState.frame : null;
  const isMorphing = morphFrame !== null;
  const displayedSegments = useMemo(
    () =>
      morphFrame
        ? buildMorphSegments(morphFrame.samples, box)
        : settledSegments,
    [morphFrame, box, settledSegments]
  );

  const displayedYScale = useMemo(() => {
    if (!morphFrame) return yScale;
    const interpolatedMax = Math.max(1, Math.round(morphFrame.yMax));
    const count = yScale.ticks.length;
    const ticks = Array.from({ length: count }, (_, i) =>
      Math.round((i / Math.max(1, count - 1)) * interpolatedMax)
    );
    return { max: interpolatedMax, ticks };
  }, [morphFrame, yScale]);

  const xAxisIndices = useMemo(
    () => selectXAxisIndices(projected.length, containerWidth < 420 ? 3 : 5),
    [projected.length, containerWidth]
  );

  const showStaticDots = !isMorphing && projected.length <= 31;
  const isolatedIndices = useMemo(() => {
    const set = new Set<number>();
    for (let i = 0; i < projected.length; i++) {
      if (projected[i].y === null) continue;
      const prevNull = i === 0 || projected[i - 1].y === null;
      const nextNull = i === projected.length - 1 || projected[i + 1].y === null;
      if (prevNull && nextNull) set.add(i);
    }
    return set;
  }, [projected]);

  const activeIndex = selection?.key === seriesKey ? selection.index : null;
  const safeActiveIndex =
    activeIndex !== null && activeIndex >= 0 && activeIndex < projected.length
      ? activeIndex
      : null;
  const activePoint =
    safeActiveIndex !== null ? projected[safeActiveIndex] : null;

  const isPeakActive = Boolean(
    activePoint &&
      activePoint.views !== null &&
      data.peak &&
      !data.hourly &&
      data.bucketDays === 1 &&
      activePoint.date === data.peak.date &&
      activePoint.views === data.peak.views
  );

  const setActiveIndex = (next: number | null) => {
    setSelection(next === null ? null : { key: seriesKey, index: next });
  };

  const updatePointerIndex = (event: PointerEvent<HTMLDivElement>) => {
    if (projected.length === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const pointerX = event.clientX - rect.left;
    const next = nearestPointIndex(projected, pointerX);
    if (next !== null) setActiveIndex(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (projected.length === 0) return;
    if (event.key === "Escape") {
      if (safeActiveIndex !== null) {
        event.stopPropagation();
        event.nativeEvent.stopPropagation();
        setActiveIndex(null);
      }
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(projected.length - 1);
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setActiveIndex(
        safeActiveIndex === null
          ? projected.length - 1
          : Math.max(0, safeActiveIndex - 1)
      );
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      setActiveIndex(
        safeActiveIndex === null
          ? 0
          : Math.min(projected.length - 1, safeActiveIndex + 1)
      );
    }
  };

  const handleFocus = () => {
    if (safeActiveIndex !== null || projected.length === 0) return;
    if (data.peak && !data.hourly && data.bucketDays === 1) {
      const peakIdx = projected.findIndex((p) => p.date === data.peak?.date);
      if (peakIdx >= 0) {
        setActiveIndex(peakIdx);
        return;
      }
    }
    for (let i = projected.length - 1; i >= 0; i--) {
      if (projected[i].views !== null) {
        setActiveIndex(i);
        return;
      }
    }
    setActiveIndex(0);
  };

  const tooltipAnchor = activePoint
    ? computeTooltipAnchor(activePoint.x, containerWidth, TOOLTIP_WIDTH)
    : null;
  const tooltipTop = activePoint
    ? Math.max(
        10,
        Math.min(CHART_HEIGHT - 74, (activePoint.y ?? bottomY) - 34)
      )
    : 10;

  const activeRangeLabel = activePoint
    ? formatPointRangeLabel(activePoint, data.hourly, data.bucketDays, data.to)
    : "";
  const activeValueLabel = activePoint
    ? activePoint.views === null
      ? "ยังไม่มีข้อมูล"
      : `${activePoint.views.toLocaleString()} ครั้ง`
    : "";

  return (
    <div className="relative overflow-hidden rounded-[12px] border border-white/[0.08] bg-[#17181c] px-2 pt-3 pb-2.5">
      {/* Subtle non-blocking top progress bar when switching to an uncached period */}
      {isRefreshing && (
        <div
          data-chart-refreshing="true"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-white/[0.06]"
        >
          <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-transparent via-[#f59e0b] to-transparent" />
        </div>
      )}

      <div
        ref={containerRef}
        tabIndex={0}
        role="group"
        aria-label={`กราฟยอดอ่าน ค่าสูงสุดในช่วง ${rawMax.toLocaleString()} ครั้ง ใช้ปุ่มลูกศรซ้ายขวาเพื่อดูยอดแต่ละช่วง`}
        onPointerMove={updatePointerIndex}
        onPointerDown={updatePointerIndex}
        onPointerLeave={() => setActiveIndex(null)}
        onPointerCancel={() => setActiveIndex(null)}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={() => setActiveIndex(null)}
        className="relative h-[220px] w-full cursor-crosshair touch-pan-y select-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]/70"
      >
        <svg
          viewBox={`0 0 ${box.width} ${box.height}`}
          width="100%"
          height={box.height}
          className={cn(
            "block transition-opacity duration-200",
            isRefreshing && "opacity-75"
          )}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={maggaColors.archiveGoldHover}
                stopOpacity="0.28"
              />
              <stop
                offset="75%"
                stopColor={maggaColors.archiveGold}
                stopOpacity="0.06"
              />
              <stop
                offset="100%"
                stopColor={maggaColors.archiveGold}
                stopOpacity="0.0"
              />
            </linearGradient>
            <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Y-axis gridlines and right-aligned tick labels */}
          {displayedYScale.ticks.map((tick, index) => {
            const ratio =
              displayedYScale.ticks.length <= 1
                ? 0
                : index / (displayedYScale.ticks.length - 1);
            const y = bottomY - ratio * plotHeight;
            return (
              <g key={index}>
                <line
                  x1={box.padLeft}
                  x2={box.width - box.padRight}
                  y1={y}
                  y2={y}
                  stroke={
                    index === 0
                      ? "rgba(255,255,255,0.12)"
                      : "rgba(255,255,255,0.06)"
                  }
                  strokeDasharray={index === 0 ? undefined : "3 4"}
                />
                <text
                  x={box.padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill={maggaColors.textMuted}
                  fontSize="11"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {formatAxisTick(tick)}
                </text>
              </g>
            );
          })}

          {/* Area fills and smooth curve paths */}
          {displayedSegments.map((segment, index) => (
            <g key={index}>
              {segment.pointCount > 1 && (
                <path d={segment.area} fill={`url(#${gradientId})`} />
              )}
              <path
                d={segment.line}
                fill="none"
                stroke={maggaColors.archiveGoldHover}
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}

          {/* Baseline ticks for unknown-data gaps and static dots for compact ranges / isolated points */}
          {!isMorphing &&
            projected.map((point) => {
              const pointKey = `${point.date}-${point.index}`;
              if (point.y === null) {
                return (
                  <line
                    key={pointKey}
                    x1={point.x}
                    x2={point.x}
                    y1={bottomY - 3}
                    y2={bottomY + 3}
                    stroke="rgba(161, 161, 170, 0.35)"
                    strokeWidth={1.25}
                  />
                );
              }
              if (!showStaticDots && !isolatedIndices.has(point.index)) {
                return null;
              }
              const isSelected = safeActiveIndex === point.index;
              return (
                <circle
                  key={pointKey}
                  cx={point.x}
                  cy={point.y}
                  r={isSelected ? 4.5 : 3}
                  fill={maggaColors.archiveGoldHover}
                  stroke="#17181c"
                  strokeWidth={1.5}
                />
              );
            })}

          {/* Interactive crosshair and active point highlight */}
          {activePoint && !isMorphing && (
            <g>
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={box.padTop}
                y2={bottomY}
                stroke="rgba(245, 158, 11, 0.45)"
                strokeWidth={1.25}
                strokeDasharray="3 3"
              />
              {activePoint.y !== null ? (
                <>
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y}
                    r={10}
                    fill="rgba(245, 158, 11, 0.18)"
                  />
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y}
                    r={4.75}
                    fill={maggaColors.archiveGoldHover}
                    stroke="#141416"
                    strokeWidth={2}
                    filter={`url(#${glowId})`}
                  />
                </>
              ) : (
                <circle
                  cx={activePoint.x}
                  cy={bottomY}
                  r={4.5}
                  fill="#17181c"
                  stroke={maggaColors.textSecondary}
                  strokeWidth={1.75}
                />
              )}
            </g>
          )}
        </svg>

        {/* Clamped floating tooltip */}
        {activePoint && tooltipAnchor && !isMorphing && (
          <div
            role="tooltip"
            style={{
              left: tooltipAnchor.left,
              top: tooltipTop,
              width: TOOLTIP_WIDTH,
            }}
            className="pointer-events-none absolute z-20 rounded-[10px] border border-white/[0.12] bg-[#141416]/95 px-3 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.6)] backdrop-blur-md transition-[left,top] duration-75 ease-out"
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="truncate text-[11px] font-medium text-[#a1a1aa]">
                {activeRangeLabel}
              </span>
              {isPeakActive && (
                <span className="shrink-0 rounded-full border border-[#d97706]/35 bg-[#d97706]/15 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-[#f59e0b]">
                  สูงสุด
                </span>
              )}
            </div>
            <p
              className={cn(
                "mt-0.5 text-sm font-bold tabular-nums",
                activePoint.views === null ? "text-[#a1a1aa]" : "text-[#f4f4f5]"
              )}
            >
              {activeValueLabel}
            </p>
          </div>
        )}
      </div>

      {/* Evenly spaced X-axis date ticks */}
      <div
        className={cn(
          "mt-1.5 flex h-5 items-center text-[11px] text-[#a1a1aa] tabular-nums",
          xAxisIndices.length === 1 ? "justify-center" : "justify-between"
        )}
        style={{ paddingLeft: box.padLeft, paddingRight: box.padRight }}
      >
        {xAxisIndices.map((idx) => {
          const point = projected[idx];
          if (!point) return null;
          return (
            <span key={`${point.date}-${point.index}`} className="truncate">
              {formatChartDate(point.date, data.hourly)}
            </span>
          );
        })}
      </div>

      {/* Screen reader live readout for keyboard scrubbing */}
      <span className="sr-only" aria-live="polite">
        {activePoint ? `${activeRangeLabel}: ${activeValueLabel}` : ""}
      </span>
    </div>
  );
}
