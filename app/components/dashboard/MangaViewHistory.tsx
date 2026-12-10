"use client";

import { useEffect, useId, useState } from "react";
import { X } from "lucide-react";
import { Alert, Modal, Spinner } from "@/app/components/ui/primitives";
import { maggaColors } from "@/lib/design-tokens";
import { authFetch } from "@/lib/auth-fetch";
import type {
  HistoryPeriod,
  ViewHistory,
  ViewPoint,
  ViewSummary,
} from "@/lib/view-history";
import { dashboardSelectClass } from "./system";

const periods: [HistoryPeriod, string][] = [
  ["1", "วันนี้ (รายชั่วโมง)"],
  ["7", "7 วัน"],
  ["30", "30 วัน"],
  ["90", "90 วัน"],
  ["365", "1 ปี"],
  ["all", "ตั้งแต่โพสต์ / ข้อมูลทั้งหมด"],
];

function dateLabel(value: string, hourly = false) {
  return new Intl.DateTimeFormat(
    "th-TH",
    hourly
      ? { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }
      : { day: "numeric", month: "short", year: "2-digit", timeZone: "Asia/Bangkok" }
  ).format(new Date(value.length === 10 ? value + "T00:00:00+07:00" : value));
}

function LineChart({
  points,
  small = false,
}: {
  points: ViewPoint[];
  small?: boolean;
}) {
  const gradientId = useId();
  const width = small ? 140 : 600;
  const height = small ? 32 : 200;
  const bottom = small ? 28 : 190;
  const plotHeight = small ? 23 : 170;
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
      height={small ? 24 : 200}
      style={{ display: "block", flexShrink: 0 }}
      preserveAspectRatio="none"
      aria-hidden={small || undefined}
      role={small ? undefined : "img"}
      aria-label={
        small
          ? undefined
          : `กราฟยอดอ่าน ค่าสูงสุดในช่วง ${maximum.toLocaleString()} ครั้ง`
      }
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
            small && (
              <line
                x1={point.x}
                x2={point.x}
                y1={bottom - 2}
                y2={bottom + 2}
                stroke={maggaColors.textMuted}
                vectorEffect="non-scaling-stroke"
              />
            )
          ) : (
            <circle
              cx={point.x}
              cy={point.y}
              r={small ? 2.5 : points.length < 32 ? 3 : 1}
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
  const [data, setData] = useState<ViewHistory | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setData(null);
    void authFetch(`/api/admin/manga/${id}/view-history?period=${period}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "โหลดสถิติไม่ได้");
        return body as ViewHistory;
      })
      .then((body) => {
        if (!controller.signal.aborted) setData(body);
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
        <div className="mb-4">
          <label
            htmlFor="history-period-select"
            className="mb-1.5 block text-xs font-semibold text-[#a1a1aa]"
          >
            ช่วงเวลา
          </label>
          <select
            id="history-period-select"
            value={period}
            onChange={(event) =>
              setPeriod(event.target.value as HistoryPeriod)
            }
            className={dashboardSelectClass}
          >
            {periods.map(([value, label]) => (
              <option
                key={value}
                value={value}
                className="bg-[#17181c] text-[#f4f4f5]"
              >
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-h-[280px]" aria-live="polite" aria-busy={loading}>
          {loading && (
            <div className="flex min-h-[280px] flex-col items-center justify-center">
              <Spinner size={28} />
              <p className="mt-4 text-sm text-[#a1a1aa]">กำลังโหลดสถิติ</p>
            </div>
          )}

          {error && (
            <Alert
              severity="warning"
              action={
                <button
                  type="button"
                  onClick={() => setRetry((value) => value + 1)}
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
              <p className="font-bold text-[#f4f4f5]">
                {data.total.toLocaleString()} ครั้งที่มีข้อมูลในช่วงนี้
              </p>
              <p className="text-sm text-[#a1a1aa]">
                {dateLabel(data.from)} ถึง {dateLabel(data.to)} · เวลาไทย
                {data.hourly
                  ? " · รายชั่วโมง"
                  : data.bucketDays > 1
                    ? ` · รวมทุก ${data.bucketDays} วัน`
                    : " · รายวัน"}
              </p>
              <p className="mb-2 text-xs text-[#a1a1aa]">
                แกนตั้ง 0 ถึง{" "}
                {Math.max(
                  1,
                  ...data.points.map((point) => point.views ?? 0)
                ).toLocaleString()}{" "}
                ครั้ง
              </p>

              <LineChart points={data.points} />

              <div className="mt-1 flex justify-between text-xs text-[#a1a1aa]">
                <span>
                  {dateLabel(data.points[0]?.date ?? data.from, data.hourly)}
                </span>
                <span>
                  {dateLabel(data.points.at(-1)?.date ?? data.to, data.hourly)}
                </span>
              </div>

              <p className="mt-2 text-sm text-[#f4f4f5]">
                {data.peak
                  ? `วันที่ยอดอ่านสูงสุด: ${dateLabel(data.peak.date)} · ${data.peak.views.toLocaleString()} ครั้ง`
                  : "ยังไม่มียอดอ่านในช่วงที่มีข้อมูล"}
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
                              ? "วันเริ่มช่วง"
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
                            {dateLabel(point.date, data.hourly)}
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
            <LineChart points={initial.points} small />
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
