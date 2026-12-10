"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  GlassTabs,
  type GlassTabOption,
} from "@/components/liquid-glass/glass-tabs";
import { Alert, Modal, Spinner } from "@/app/components/ui/primitives";
import { maggaColors } from "@/lib/design-tokens";
import { authFetch } from "@/lib/auth-fetch";
import type {
  HistoryPeriod,
  ViewHistory,
  ViewPoint,
  ViewSummary,
} from "@/lib/view-history";
import ViewHistoryInteractiveChart from "./ViewHistoryInteractiveChart";
import {
  formatChartDate,
  formatPointRangeLabel,
} from "./view-history-chart";

const periodOptions: readonly GlassTabOption<HistoryPeriod>[] = [
  { value: "1", label: "วันนี้", "aria-label": "วันนี้ (รายชั่วโมง)" },
  { value: "7", label: "7 วัน" },
  { value: "30", label: "30 วัน" },
  { value: "90", label: "90 วัน" },
  { value: "365", label: "1 ปี" },
  {
    value: "all",
    label: "ทั้งหมด",
    "aria-label": "ตั้งแต่โพสต์ / ข้อมูลทั้งหมด",
  },
];

function dateLabel(value: string, hourly = false) {
  return formatChartDate(value, hourly);
}

function SparklineChart({ points }: { points: ViewPoint[] }) {
  const gradientId = useId();
  const width = 140;
  const height = 32;
  const bottom = 28;
  const plotHeight = 23;
  const maximum = Math.max(1, ...points.map((point) => point.views ?? 0));
  const segments: { line: string; start: number; end: number }[] = [];
  let segment: (typeof segments)[number] | null = null;
  let previousY = 0;

  const coordinates = points.map((point, index) => {
    const x = 10 + (index / Math.max(1, points.length - 1)) * (width - 20);
    return {
      ...point,
      x,
      y: bottom - ((point.views ?? 0) / maximum) * plotHeight,
    };
  });

  for (const { views, x, y } of coordinates) {
    if (views === null) {
      segment = null;
      continue;
    }
    if (!segment) {
      segment = { line: `M${x},${y}`, start: x, end: x };
      segments.push(segment);
    } else {
      const middle = (segment.end + x) / 2;
      segment.line += ` C${middle},${previousY} ${middle},${y} ${x},${y}`;
      segment.end = x;
    }
    previousY = y;
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={24}
      style={{ display: "block", flexShrink: 0 }}
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={maggaColors.archiveGoldHover}
            stopOpacity="0.25"
          />
          <stop
            offset="100%"
            stopColor={maggaColors.archiveGoldHover}
            stopOpacity="0.02"
          />
        </linearGradient>
      </defs>
      {[bottom - plotHeight, bottom - plotHeight / 2, bottom].map((y) => (
        <line
          key={y}
          x1="4"
          x2={width - 4}
          y1={y}
          y2={y}
          stroke={maggaColors.border}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {segments.map(({ line, start, end }, index) => (
        <g key={index}>
          <path
            d={`${line} L${end},${bottom} L${start},${bottom} Z`}
            fill={`url(#${gradientId})`}
          />
          <path
            d={line}
            fill="none"
            stroke={maggaColors.archiveGoldHover}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
      {coordinates.map((point) => (
        <g key={point.date}>
          <title>{`${dateLabel(point.date, point.date.length > 10)} · ${point.views === null ? "ยังไม่มีข้อมูล" : `${point.views.toLocaleString()} ครั้ง`}`}</title>
          {point.views === null ? (
            <line
              x1={point.x}
              x2={point.x}
              y1={bottom - 2}
              y2={bottom + 2}
              stroke={maggaColors.textMuted}
              vectorEffect="non-scaling-stroke"
            />
          ) : (
            <circle
              cx={point.x}
              cy={point.y}
              r={2.5}
              fill={maggaColors.archiveGoldHover}
            />
          )}
        </g>
      ))}
    </svg>
  );
}

export function HistoryDialog({
  id,
  title,
  close,
}: {
  id: string;
  title: string;
  close: () => void;
}) {
  const [period, setPeriod] = useState<HistoryPeriod>("7");
  const [loaded, setLoaded] = useState<{
    id: string;
    history: ViewHistory;
  } | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);

  const cacheRef = useRef<{
    id: string;
    byPeriod: Partial<Record<HistoryPeriod, ViewHistory>>;
  }>({ id, byPeriod: {} });

  const data = loaded?.id === id ? loaded.history : null;

  useEffect(() => {
    if (cacheRef.current.id !== id) {
      cacheRef.current = { id, byPeriod: {} };
    }

    const cached = cacheRef.current.byPeriod[period];
    if (cached) {
      setLoaded({ id, history: cached });
      setError("");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");
    void authFetch(`/api/admin/manga/${id}/view-history?period=${period}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "โหลดสถิติไม่ได้");
        return body as ViewHistory;
      })
      .then((body) => {
        if (!controller.signal.aborted) {
          cacheRef.current.byPeriod[period] = body;
          setLoaded({ id, history: body });
        }
      })
      .catch((reason: Error) => {
        if (!controller.signal.aborted) setError(reason.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, period, retry]);

  return (
    <Modal
      open
      onClose={close}
      maxWidth="md"
      ariaLabel="สถิติยอดอ่าน"
      className="max-sm:h-dvh max-sm:max-h-dvh max-sm:rounded-none"
    >
      <div className="flex items-start justify-between gap-2 border-b border-white/[0.08] px-5 py-4">
        <div className="min-w-0">
          <span
            id="view-history-title"
            className="block text-lg font-bold text-[#f4f4f5]"
          >
            สถิติยอดอ่าน
          </span>
          <span className="block break-words text-sm text-[#a1a1aa]">
            {title}
          </span>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="ปิดสถิติยอดอ่าน"
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-[#f4f4f5]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="p-5">
        <div className="mb-4 overflow-x-auto py-1">
          <GlassTabs<HistoryPeriod>
            aria-label="ช่วงเวลา"
            size="sm"
            value={period}
            onValueChange={setPeriod}
            highlightClassName="bg-[#d97706]"
            options={periodOptions}
            className="border border-white/[0.08] bg-[#17181c] dark:bg-[#17181c]"
          />
        </div>

        <div className="min-h-[300px]" aria-busy={loading}>
          {loading && !data && (
            <div
              className="flex min-h-[300px] flex-col items-center justify-center"
              aria-live="polite"
            >
              <Spinner size={28} />
              <p className="mt-4 text-sm text-[#a1a1aa]">กำลังโหลดสถิติ</p>
            </div>
          )}

          {error && (
            <Alert
              severity="warning"
              className="mb-4"
              action={
                <button
                  type="button"
                  onClick={() => {
                    delete cacheRef.current.byPeriod[period];
                    setRetry((value) => value + 1);
                  }}
                  className="cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
                >
                  ลองใหม่
                </button>
              }
            >
              {error}
            </Alert>
          )}

          {data && (
            <>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-xl font-bold text-[#f4f4f5] tabular-nums">
                    {data.total.toLocaleString()}{" "}
                    <span className="text-sm font-medium text-[#a1a1aa]">
                      ครั้งในช่วงนี้
                    </span>
                  </p>
                  <p className="text-xs text-[#a1a1aa]">
                    {dateLabel(data.from)} ถึง {dateLabel(data.to)} · เวลาไทย
                    {data.hourly
                      ? " · รายชั่วโมง"
                      : data.bucketDays > 1
                        ? ` · รวมทุก ${data.bucketDays} วัน`
                        : " · รายวัน"}
                  </p>
                </div>

                <div className="text-right">
                  {data.peak ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d97706]/30 bg-[#d97706]/12 px-2.5 py-1 text-xs font-medium text-[#f59e0b] tabular-nums">
                      สูงสุด {dateLabel(data.peak.date)} ·{" "}
                      {data.peak.views.toLocaleString()} ครั้ง
                    </span>
                  ) : (
                    <span className="text-xs text-[#a1a1aa]">
                      ยังไม่มียอดอ่านในช่วงนี้
                    </span>
                  )}
                </div>
              </div>

              <ViewHistoryInteractiveChart data={data} isRefreshing={loading} />

              <p className="mt-2 text-xs text-[#8b8b94]">
                ชี้เมาส์หรือแตะลากบนกราฟเพื่อดูยอดอ่านแต่ละช่วงเวลา
              </p>

              <Alert severity="info" className="mt-4">
                เริ่มเก็บกราฟ {dateLabel(data.startedAt)} ยอดเดิมก่อนเริ่มเก็บ{" "}
                {data.baselineViews.toLocaleString()} ครั้งไม่สามารถแยกย้อนหลังได้
                ช่องว่างคือยังไม่มีข้อมูล ยอดวันนี้และวันเริ่มเก็บอาจยังไม่ครบวัน
                ยอดอ่านพื้นฐานนับโดยไม่ใช้คุกกี้และกันการส่งคำขอเดิมซ้ำ
                หากอนุญาตคุกกี้วัดผล
                จะกันยอดซ้ำของเบราว์เซอร์เดิมภายใน 10 นาทีเพิ่มเติม
                ยอดอ่านไม่ใช่จำนวนคนไม่ซ้ำ
              </Alert>

              <details className="mt-4">
                <summary className="min-h-[44px] cursor-pointer py-2 text-sm font-medium text-[#f4f4f5]">
                  ดูตารางข้อมูล
                </summary>
                <div className="max-h-[280px] overflow-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-[#a1a1aa]">
                        <th scope="col" className="p-2 font-semibold">
                          {data.hourly
                            ? "เวลา"
                            : data.bucketDays > 1
                              ? "ช่วงวันที่"
                              : "วันที่"}
                        </th>
                        <th scope="col" className="p-2 font-semibold">
                          ยอดอ่าน
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.points.map((point) => (
                        <tr
                          key={point.date}
                          className="border-b border-white/[0.08]"
                        >
                          <td className="p-2">
                            {formatPointRangeLabel(
                              point,
                              data.hourly,
                              data.bucketDays,
                              data.to
                            )}
                          </td>
                          <td className="p-2 tabular-nums">
                            {point.views === null
                              ? "ไม่มีข้อมูล"
                              : point.views.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default function MangaViewHistory({
  id,
  title,
  initial,
}: {
  id: string;
  title: string;
  initial?: ViewSummary | null;
}) {
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const contextId = useId();
  const label = initial
    ? `7 วัน · ${initial.points.reduce((sum, point) => sum + (point.views ?? 0), 0).toLocaleString()} ครั้ง`
    : "ยังไม่เริ่มเก็บ · ดูสถิติ";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="กดกราฟเพื่อเลือกช่วงเวลาและดูรายละเอียด"
        aria-labelledby={`${labelId} ${contextId}`}
        aria-haspopup="dialog"
        className="flex h-[56px] w-full min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-lg p-1 text-[#f59e0b] transition hover:bg-[#d97706]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b]"
      >
        {initial ? (
          <>
            <span
              id={labelId}
              className="w-full shrink-0 truncate text-left text-xs leading-[1.45] font-medium tabular-nums"
            >
              {label}
            </span>
            <SparklineChart points={initial.points} />
          </>
        ) : (
          <span id={labelId} className="text-xs leading-[1.45] font-medium">
            {label}
          </span>
        )}
      </button>
      <span id={contextId} className="sr-only">
        ดูสถิติยอดอ่าน {title}
      </span>
      {open && (
        <HistoryDialog id={id} title={title} close={() => setOpen(false)} />
      )}
    </>
  );
}
