import { shiftDay, type ViewPoint } from "@/lib/view-history";

export type ChartBox = {
  width: number;
  height: number;
  padTop: number;
  padRight: number;
  padBottom: number;
  padLeft: number;
};

export type ProjectedPoint = {
  date: string;
  views: number | null;
  x: number;
  y: number | null;
  index: number;
};

export type ChartSegment = {
  line: string;
  area: string;
  startX: number;
  endX: number;
  pointCount: number;
};

const NICE_MULTIPLIERS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10] as const;

export function buildYAxisTicks(maximum: number): {
  max: number;
  ticks: number[];
} {
  const safeMax = Number.isFinite(maximum) ? Math.max(0, maximum) : 0;
  if (safeMax <= 1) {
    return { max: 1, ticks: [0, 1] };
  }
  if (safeMax <= 4) {
    const ceiling = Math.ceil(safeMax);
    const ticks = Array.from({ length: ceiling + 1 }, (_, i) => i);
    return { max: ceiling, ticks };
  }

  const targetIntervals = 4;
  const rawStep = safeMax / targetIntervals;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));

  let step = magnitude * 10;
  for (const mult of NICE_MULTIPLIERS) {
    const candidate = mult * magnitude;
    if (candidate >= rawStep && Number.isInteger(candidate)) {
      step = candidate;
      break;
    }
  }
  step = Math.max(1, Math.ceil(step));

  const intervals = Math.max(2, Math.ceil(safeMax / step));
  const max = intervals * step;
  const ticks = Array.from({ length: intervals + 1 }, (_, i) => i * step);
  return { max, ticks };
}

export function projectChartPoints(
  points: ViewPoint[],
  box: ChartBox,
  yMax: number
): ProjectedPoint[] {
  if (points.length === 0) return [];

  const safeMax = Math.max(1, Number.isFinite(yMax) ? yMax : 1);
  const plotWidth = Math.max(1, box.width - box.padLeft - box.padRight);
  const plotHeight = Math.max(1, box.height - box.padTop - box.padBottom);
  const bottomY = box.height - box.padBottom;

  return points.map((point, index) => {
    const x =
      points.length === 1
        ? box.padLeft + plotWidth / 2
        : box.padLeft + (index / (points.length - 1)) * plotWidth;
    const y =
      point.views === null
        ? null
        : bottomY - Math.max(0, Math.min(1, point.views / safeMax)) * plotHeight;
    return {
      date: point.date,
      views: point.views,
      x,
      y,
      index,
    };
  });
}

function buildSegmentsFromXY(
  coords: { x: number; y: number | null }[],
  bottomY: number
): ChartSegment[] {
  const segments: ChartSegment[] = [];
  let current: {
    line: string;
    startX: number;
    endX: number;
    prevY: number;
    pointCount: number;
  } | null = null;

  const flush = () => {
    if (!current) return;
    segments.push({
      line: current.line,
      area: `${current.line} L${current.endX},${bottomY} L${current.startX},${bottomY} Z`,
      startX: current.startX,
      endX: current.endX,
      pointCount: current.pointCount,
    });
    current = null;
  };

  for (const { x, y } of coords) {
    if (y === null || !Number.isFinite(x) || !Number.isFinite(y)) {
      flush();
      continue;
    }
    if (!current) {
      current = {
        line: `M${x},${y}`,
        startX: x,
        endX: x,
        prevY: y,
        pointCount: 1,
      };
    } else {
      const midX = (current.endX + x) / 2;
      current.line += ` C${midX},${current.prevY} ${midX},${y} ${x},${y}`;
      current.endX = x;
      current.prevY = y;
      current.pointCount += 1;
    }
  }

  flush();
  return segments;
}

export function buildSmoothSegments(
  projected: ProjectedPoint[],
  bottomY: number
): ChartSegment[] {
  return buildSegmentsFromXY(projected, bottomY);
}

export function sampleSeriesY(
  points: ViewPoint[],
  yMax: number,
  sampleCount = 64
): (number | null)[] {
  const count = Math.max(2, sampleCount);
  if (points.length === 0) {
    return Array.from({ length: count }, () => null);
  }
  const safeMax = Math.max(1, Number.isFinite(yMax) ? yMax : 1);

  if (points.length === 1) {
    const val =
      points[0].views === null
        ? null
        : Math.max(0, Math.min(1, points[0].views / safeMax));
    return Array.from({ length: count }, () => val);
  }

  const samples: (number | null)[] = new Array(count);
  const lastIndex = points.length - 1;

  for (let i = 0; i < count; i++) {
    const pos = (i / (count - 1)) * lastIndex;
    const leftIdx = Math.floor(pos);
    const rightIdx = Math.min(lastIndex, Math.ceil(pos));
    const frac = pos - leftIdx;
    const leftVal = points[leftIdx].views;
    const rightVal = points[rightIdx].views;

    if (leftVal === null && rightVal === null) {
      samples[i] = null;
    } else if (leftVal === null) {
      samples[i] = frac >= 0.5 ? Math.max(0, Math.min(1, (rightVal ?? 0) / safeMax)) : null;
    } else if (rightVal === null) {
      samples[i] = frac <= 0.5 ? Math.max(0, Math.min(1, leftVal / safeMax)) : null;
    } else {
      const blended = leftVal + (rightVal - leftVal) * frac;
      samples[i] = Math.max(0, Math.min(1, blended / safeMax));
    }
  }

  return samples;
}

export function interpolateSeries(
  from: (number | null)[],
  to: (number | null)[],
  progress: number
): (number | null)[] {
  const t = Math.max(0, Math.min(1, progress));
  const length = Math.max(from.length, to.length);
  const result: (number | null)[] = new Array(length);

  for (let i = 0; i < length; i++) {
    const a = from[i] ?? null;
    const b = to[i] ?? null;

    if (t <= 0) {
      result[i] = a;
    } else if (t >= 1) {
      result[i] = b;
    } else if (a === null && b === null) {
      result[i] = null;
    } else if (a === null && b !== null) {
      result[i] = b * t;
    } else if (a !== null && b === null) {
      result[i] = a * (1 - t);
    } else {
      result[i] = (a as number) + ((b as number) - (a as number)) * t;
    }
  }

  return result;
}

export function buildMorphSegments(
  normalized: (number | null)[],
  box: ChartBox
): ChartSegment[] {
  if (normalized.length === 0) return [];
  const plotWidth = Math.max(1, box.width - box.padLeft - box.padRight);
  const plotHeight = Math.max(1, box.height - box.padTop - box.padBottom);
  const bottomY = box.height - box.padBottom;

  const coords = normalized.map((value, index) => {
    const x =
      normalized.length === 1
        ? box.padLeft + plotWidth / 2
        : box.padLeft + (index / (normalized.length - 1)) * plotWidth;
    const y =
      value === null
        ? null
        : bottomY - Math.max(0, Math.min(1, value)) * plotHeight;
    return { x, y };
  });

  return buildSegmentsFromXY(coords, bottomY);
}

export function nearestPointIndex(
  projected: ProjectedPoint[],
  pointerX: number
): number | null {
  if (projected.length === 0) return null;
  if (projected.length === 1) return 0;

  let bestIndex = 0;
  let bestDistance = Math.abs(projected[0].x - pointerX);

  for (let i = 1; i < projected.length; i++) {
    const distance = Math.abs(projected[i].x - pointerX);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
  }

  return bestIndex;
}

export function selectXAxisIndices(length: number, maxTicks: number): number[] {
  if (length <= 0 || maxTicks <= 0) return [];
  if (length === 1 || maxTicks === 1) return [0];
  if (length <= maxTicks) {
    return Array.from({ length }, (_, i) => i);
  }

  const indices = new Set<number>([0, length - 1]);
  const innerCount = maxTicks - 2;
  for (let i = 1; i <= innerCount; i++) {
    indices.add(Math.round((i / (maxTicks - 1)) * (length - 1)));
  }

  return Array.from(indices).sort((a, b) => a - b);
}

export function formatChartDate(value: string, hourly = false): string {
  const date = new Date(value.length === 10 ? `${value}T00:00:00+07:00` : value);
  return new Intl.DateTimeFormat(
    "th-TH",
    hourly
      ? { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }
      : {
          day: "numeric",
          month: "short",
          year: "2-digit",
          timeZone: "Asia/Bangkok",
        }
  ).format(date);
}

export function formatPointRangeLabel(
  point: ViewPoint,
  hourly: boolean,
  bucketDays: number,
  maxDate?: string
): string {
  if (hourly) {
    return `${formatChartDate(point.date, true)} น.`;
  }
  if (bucketDays > 1 && point.date.length === 10) {
    const rawEndDay = shiftDay(point.date, bucketDays - 1);
    const endDay =
      maxDate && maxDate.length === 10 && rawEndDay > maxDate
        ? maxDate
        : rawEndDay;
    if (endDay <= point.date) {
      return formatChartDate(point.date, false);
    }
    return `${formatChartDate(point.date, false)} – ${formatChartDate(endDay, false)}`;
  }
  return formatChartDate(point.date, false);
}

export function computeTooltipAnchor(
  pointX: number,
  containerWidth: number,
  tooltipWidth = 200
): { left: number; align: "left" | "right" } {
  const margin = 8;
  const offset = 14;
  const safeContainer = Math.max(tooltipWidth + margin * 2, containerWidth);
  const preferRight = pointX + offset + tooltipWidth + margin <= safeContainer;

  if (preferRight) {
    const left = Math.max(
      margin,
      Math.min(safeContainer - tooltipWidth - margin, pointX + offset)
    );
    return { left, align: "left" };
  }

  const left = Math.max(
    margin,
    Math.min(safeContainer - tooltipWidth - margin, pointX - offset - tooltipWidth)
  );
  return { left, align: "right" };
}
