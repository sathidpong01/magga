# View History Full Chart Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the admin `HistoryDialog` view-history chart with interactive hover/touch/keyboard scrubbing tooltips, smooth SVG line/area morphing across period switches with in-session caching, `GlassTabs` period selection, and an updated `magga-development` project skill—without touching the small sparkline chart.

**Architecture:** Extract pure chart geometry, nice Y-axis tick scaling, multi-day/hourly label formatting, nearest-point lookup, and fixed-grid series resampling/morphing into `app/components/dashboard/view-history-chart.ts`. Render the full interactive SVG chart in `app/components/dashboard/ViewHistoryInteractiveChart.tsx` using `ResizeObserver` for 1:1 pixel coordinates, `requestAnimationFrame` path morphing, pointer/keyboard scrubbing, and a clamped floating tooltip. Update `HistoryDialog` in `app/components/dashboard/MangaViewHistory.tsx` to use `GlassTabs`, per-period in-memory caching, and keep-previous-data loading states while leaving the small sparkline intact.

**Tech Stack:** Next.js 16.5.1, React 19.3.1, TypeScript 6.0.3, Tailwind CSS v4, `@ui-sdk/react` (`GlassTabs` from `components/liquid-glass/glass-tabs.tsx`), Lucide React, `bun:test`.

**Spec:** `docs/superpowers/specs/2026-12-10-view-history-chart-upgrade-design.md`

## Global Constraints

- Do NOT modify the small sparkline chart (`LineChart` when `small = true`) or break `__tests__/admin-overview-history.test.tsx`.
- Do NOT install any third-party charting library.
- Do NOT modify any file under `components/liquid-glass/`; use `GlassTabs` via props/classes only.
- Strictly enforce No Purple Policy (`lib/design-tokens.ts` tokens only: `#141416`, `#1e1e22`, `#17181c`, `#d97706`, `#f59e0b`, `#f4f4f5`, `#a1a1aa`, `rgba(255,255,255,0.08)`).
- Never bridge `views === null` unknown-data gaps; recorded `0` must plot at baseline with an active gold point.
- Prevent CLS: chart container keeps a fixed height (`220px` plot + reserved X-axis row) during initial load, refetching, and period morphing.
- Respect `prefers-reduced-motion: reduce` (skip morph animation and snap immediately).
- Bump project version via `bun run version minor` before finishing.

## Review Focus

1. **Single-point or all-null dataset (`points.length === 1` or every `point.views === null`):** Chart must not produce `NaN` SVG coordinates or divide by zero; a single recorded point centers horizontally and renders a visible marker and hoverable tooltip.
2. **Unknown-data gaps (`views === null`) surrounded by recorded values:** Path must split into separate segments without bridging across `null`, morphing must not draw bogus bridges once settled (`progress === 1`), and hovering over a gap date must report `ยังไม่มีข้อมูล` instead of skipping silently.
3. **Multi-day buckets (`bucketDays > 1` on `all` period) and hourly slots (`hourly === true` on `1` period):** Tooltip must display the full date range (`4 ธ.ค. 69 – 6 ธ.ค. 69`) for multi-day buckets and time (`14:00 น.`) for hourly points, never a misleading single day when days are aggregated.
4. **Rapid period switching / slow network / fetch failure after data is loaded:** In-flight requests must abort cleanly, previously displayed data must stay mounted (no blank spinner flash), cached periods must switch immediately without refetching, and a failed refetch must surface the retry alert cleanly without corrupting the cache.
5. **Tooltip edge clamping on narrow/mobile viewports:** Hovering near the leftmost or rightmost point must flip/clamp the floating tooltip inside the chart container so text is never clipped off-screen.

---

### Task 1: Pure Chart Geometry, Formatting & Morph Interpolation Module

**Files:**
- Create: `app/components/dashboard/view-history-chart.ts`
- Test: `__tests__/view-history-chart.test.ts`

**Interfaces:**
- Consumes: `ViewPoint` from `@/lib/view-history`, `shiftDay` from `@/lib/view-history`.
- Produces:
  - `export type ChartBox = { width: number; height: number; padTop: number; padRight: number; padBottom: number; padLeft: number }`
  - `export type ProjectedPoint = { date: string; views: number | null; x: number; y: number | null; index: number }`
  - `export type ChartSegment = { line: string; area: string; startX: number; endX: number; pointCount: number }`
  - `export function buildYAxisTicks(maximum: number): { max: number; ticks: number[] }`
  - `export function projectChartPoints(points: ViewPoint[], box: ChartBox, yMax: number): ProjectedPoint[]`
  - `export function buildSmoothSegments(projected: ProjectedPoint[], bottomY: number): ChartSegment[]`
  - `export function sampleSeriesY(points: ViewPoint[], yMax: number, sampleCount?: number): (number | null)[]`
  - `export function interpolateSeries(from: (number | null)[], to: (number | null)[], progress: number): (number | null)[]`
  - `export function buildMorphSegments(normalized: (number | null)[], box: ChartBox): ChartSegment[]`
  - `export function nearestPointIndex(projected: ProjectedPoint[], pointerX: number): number | null`
  - `export function selectXAxisIndices(length: number, maxTicks: number): number[]`
  - `export function formatChartDate(value: string, hourly?: boolean): string`
  - `export function formatPointRangeLabel(point: ViewPoint, hourly: boolean, bucketDays: number): string`
  - `export function computeTooltipAnchor(pointX: number, containerWidth: number, tooltipWidth?: number): { left: number; align: "left" | "right" }`

- [ ] **Step 1: Write the failing unit tests in `__tests__/view-history-chart.test.ts`**

Cover:
- `buildYAxisTicks`: `0` → `{ max: 1, ticks: [0, 1] }`, `3` → `{ max: 4, ticks: [0, 1, 2, 3, 4] }` (or nice integer ticks `>= maximum` starting at `0`, strictly increasing, max 5 ticks), `58` → `{ max: 60, ticks: [0, 15, 30, 45, 60] }`, `1240` → nice ceiling `>= 1240` with 4–5 evenly spaced ticks.
- `projectChartPoints`: empty `[]` → `[]`; single point `[{ date: "2026-12-10", views: 5 }]` centers horizontally (`x === padLeft + plotWidth / 2`) with no `NaN`; `views: null` yields `y: null`; `views: 0` yields `y === height - padBottom`; all-null dataset yields all `y: null` with finite `x`.
- `buildSmoothSegments`: splits around `null` gaps (e.g. `[4, 0, null, 7, 2]` → 2 segments, each with `C` curves, never bridging `null`); single isolated non-null point produces a segment with `pointCount === 1`, `line` starting with `M` and no `NaN`.
- `sampleSeriesY` & `interpolateSeries` & `buildMorphSegments`: resampling 7 points and 30 points produces equal-length arrays (`64`), `interpolateSeries(from, to, 0)` equals `from`, `interpolateSeries(from, to, 1)` equals `to`, `progress = 0.5` yields finite midpoint values and handles `null -> value` (emerges from `0`) and `value -> null` (fades toward `0`, becomes `null` at `1`).
- `nearestPointIndex`: returns `null` for empty array, returns exact closest index including `views: null` gap points, clamps pointers left of `padLeft` to `0` and right of `width - padRight` to `length - 1`.
- `selectXAxisIndices`: always includes `0` and `length - 1` when `length > 1`, returns `[0]` for `length === 1`, `[]` for `0`, and never exceeds `maxTicks`.
- `formatPointRangeLabel`: hourly (`2026-12-10T14:00:00+07:00`) contains `14:00` and `น.`; single day (`bucketDays = 1`) matches Thai short date; multi-day bucket (`bucketDays = 3`) formats start–end range using `shiftDay(point.date, bucketDays - 1)`.
- `computeTooltipAnchor`: keeps `left` clamped within `[8, containerWidth - tooltipWidth - 8]` on narrow (`320px`) and desktop (`640px`) widths, flipping alignment cleanly near the right edge.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test __tests__/view-history-chart.test.ts`
Expected: FAIL because `@/app/components/dashboard/view-history-chart` does not exist yet.

- [ ] **Step 3: Implement `app/components/dashboard/view-history-chart.ts`**

Implement all exported types and pure functions listed in `Interfaces` above using `shiftDay` from `@/lib/view-history` and `Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", ... })`. Ensure `buildYAxisTicks` uses clean 1/2/2.5/5×10^n step rounding with 2–4 intervals so gridlines always have whole-number labels. Ensure `buildSmoothSegments` uses midpoint horizontal cubic Bézier (`C mid,prevY mid,y x,y`) matching the existing visual style.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test __tests__/view-history-chart.test.ts`
Expected: PASS (all assertions green).

- [ ] **Step 5: Commit**

```bash
git add app/components/dashboard/view-history-chart.ts __tests__/view-history-chart.test.ts
git commit -m "feat: add view history chart geometry and morph interpolation helpers"
```

---

### Task 2: Interactive Full Chart Component (`ViewHistoryInteractiveChart`)

**Files:**
- Create: `app/components/dashboard/ViewHistoryInteractiveChart.tsx`
- Test: `__tests__/view-history-interactive-chart.test.tsx`

**Interfaces:**
- Consumes: All exports from `./view-history-chart`, `ViewHistory` from `@/lib/view-history`, `maggaColors` from `@/lib/design-tokens`, `cn` from `@/lib/cn`.
- Produces:
  - `export default function ViewHistoryInteractiveChart(props: { data: ViewHistory; isRefreshing?: boolean }): JSX.Element`

- [ ] **Step 1: Write the failing render & structure tests in `__tests__/view-history-interactive-chart.test.tsx`**

Use `renderToStaticMarkup` + `node-html-parser` (matching project convention in `__tests__/admin-overview-history.test.tsx`) to verify:
1. Renders a true-aspect `<svg>` (NO `preserveAspectRatio="none"`), Y-axis tick labels, X-axis date labels, interactive keyboard-focusable region (`tabIndex="0"`), and an `aria-live="polite"` status node for screen readers.
2. Renders separate non-bridged `<path>` segments when `data.points` contains `views: null` gaps, and baseline gap indicators without throwing on all-null or single-point datasets.
3. Renders a subtle non-blocking refreshing indicator (`data-chart-refreshing="true"`) when `isRefreshing={true}` while keeping the `<svg>` chart visible.
4. Contains zero purple hex/class values (`#8b5cf6`, `#7c3aed`, `#a78bfa`, `purple`, `violet`).

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test __tests__/view-history-interactive-chart.test.tsx`
Expected: FAIL because `ViewHistoryInteractiveChart` does not exist yet.

- [ ] **Step 3: Implement `app/components/dashboard/ViewHistoryInteractiveChart.tsx`**

Build the `'use client'` component with:
- Container `ref` + `ResizeObserver` measuring width (initial fallback `640`, height `220`, `padTop: 16, padRight: 16, padBottom: 14, padLeft: 44`).
- Smooth morphing via `requestAnimationFrame` (~300ms, cubic ease-out `1 - (1 - t) ** 3`):
  - Keep `previousSamplesRef` (`sampleSeriesY(prevPoints, prevYMax, 64)`) and `previousYMaxRef`.
  - When `data.points` changes and `window.matchMedia("(prefers-reduced-motion: reduce)").matches` is false, animate `morphProgress` from `0` to `1`, rendering `buildMorphSegments(interpolateSeries(...), box)` and smoothly interpolating the displayed Y-axis max label/ticks during the transition, then snapping cleanly to exact `buildSmoothSegments(projected, bottomY)` at rest so dots and tooltips are 100% exact.
  - Cancel any pending `requestAnimationFrame` on unmount or when a newer dataset arrives.
- Pointer & touch scrubbing (`onPointerMove`, `onPointerDown`, `onPointerLeave`, `onPointerCancel`, `touch-action: pan-y` on the SVG container):
  - Convert `clientX - rect.left` to `pointerX`, call `nearestPointIndex(projected, pointerX)`, set `activeIndex`.
- Keyboard navigation on the chart region (`ArrowLeft`, `ArrowRight`, `Home`, `End`, `Escape` to clear selection; `onFocus` selects the peak or last non-null point if none selected).
- Visual indicators when `activeIndex !== null`:
  - Dashed vertical crosshair `<line>` at `activePoint.x` (`rgba(245, 158, 11, 0.45)`).
  - Active glow halo + crisp Archive Gold `#f59e0b` point dot (with dark `#141416` stroke) when `views !== null`, or muted hollow circle at baseline when `views === null`.
  - Floating tooltip card positioned via `computeTooltipAnchor(activePoint.x, width)` inside the chart wrapper (`pointer-events-none`, `bg-[#17181c]/95`, `backdrop-blur-md`, `border border-white/[0.12]`, `rounded-[10px]`, `shadow-[0_12px_32px_rgba(0,0,0,0.55)]`), displaying:
    - Date/time or bucket range via `formatPointRangeLabel(activePoint, data.hourly, data.bucketDays)`
    - Value in crisp `tabular-nums`: `${activePoint.views.toLocaleString()} ครั้ง` (in `#f59e0b` / `#f4f4f5`) or `ยังไม่มีข้อมูล` (in `#a1a1aa`)
    - Compact gold pill `สูงสุด` when `data.peak && !data.hourly && data.bucketDays === 1 && activePoint.date === data.peak.date && activePoint.views === data.peak.views`.
- Subtle top progress shimmer bar (`h-[2px]`) when `isRefreshing` is true, without unmounting the SVG.
- Evenly spaced X-axis labels below the SVG using `selectXAxisIndices(data.points.length, width < 420 ? 3 : 5)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test __tests__/view-history-interactive-chart.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/components/dashboard/ViewHistoryInteractiveChart.tsx __tests__/view-history-interactive-chart.test.tsx
git commit -m "feat: add interactive view history chart with tooltips and smooth morphing"
```

---

### Task 3: Upgrade `HistoryDialog` with `GlassTabs`, Caching, and Keep-Previous-Data Flow

**Files:**
- Modify: `app/components/dashboard/MangaViewHistory.tsx`
- Test: `__tests__/admin-overview-history.test.tsx` (verify untouched sparkline tests still pass)
- Test: `__tests__/view-history-dialog.test.tsx` (new focused tests for `HistoryDialog` structure)

**Interfaces:**
- Consumes: `ViewHistoryInteractiveChart` from `./ViewHistoryInteractiveChart`, `GlassTabs` from `@/components/liquid-glass/glass-tabs`, `formatChartDate` from `./view-history-chart`.
- Produces: Preserves exact public exports of `app/components/dashboard/MangaViewHistory.tsx`:
  - `export function HistoryDialog({ id, title, close }: { id: string; title: string; close: () => void })`
  - `export default function MangaViewHistory({ id, title, initial }: { id: string; title: string; initial?: ViewSummary | null })`

- [ ] **Step 1: Write the failing test in `__tests__/view-history-dialog.test.tsx`**

Mock `@/app/components/ui/primitives/Portal` (`Portal: ({ children }) => children`) so `Modal` renders its dialog markup under `renderToStaticMarkup`, then verify `HistoryDialog` renders:
- `GlassTabs` segmented radiogroup (`aria-label="ช่วงเวลา"`) with all 6 period options (`วันนี้`, `7 วัน`, `30 วัน`, `90 วัน`, `1 ปี`, `ทั้งหมด`), no `<select id="history-period-select">`.
- Initial loading state shows spinner in fixed-height container (`min-h-[300px]`) without crashing during SSR markup render.
- Accessible dialog close button (`aria-label="ปิดสถิติยอดอ่าน"`) and title (`สถิติยอดอ่าน` + manga title).

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test __tests__/view-history-dialog.test.tsx`
Expected: FAIL because `HistoryDialog` still renders `<select id="history-period-select">`.

- [ ] **Step 3: Update `HistoryDialog` in `app/components/dashboard/MangaViewHistory.tsx`**

Make the following scoped updates while leaving `LineChart` (small sparkline) and `MangaViewHistory` default export completely unchanged:
1. Replace `<select>` with `<GlassTabs<HistoryPeriod>>` inside an `overflow-x-auto pb-1` wrapper:
   - `aria-label="ช่วงเวลา"`
   - `highlightClassName="bg-[#d97706]"`
   - `size="sm"`
   - Options:
     - `{ value: "1", label: "วันนี้", "aria-label": "วันนี้ (รายชั่วโมง)" }`
     - `{ value: "7", label: "7 วัน" }`
     - `{ value: "30", label: "30 วัน" }`
     - `{ value: "90", label: "90 วัน" }`
     - `{ value: "365", label: "1 ปี" }`
     - `{ value: "all", label: "ทั้งหมด", "aria-label": "ตั้งแต่โพสต์ / ข้อมูลทั้งหมด" }`
2. Add per-dialog period cache `cacheRef = useRef<Partial<Record<HistoryPeriod, ViewHistory>>>({})` (cleared when `id` changes) and `retry` counter that bypasses cache when explicitly retried:
   - When switching `period`: if `cacheRef.current[period]` exists and not triggered by `retry`, immediately `setData(cached)`, `setError("")`, `setLoading(false)` — zero network delay, instant smooth morph!
   - When fetching an uncached period: do **NOT** call `setData(null)`. Set `setLoading(true)` and `setError("")`, keep the existing `data` mounted so `<ViewHistoryInteractiveChart data={data} isRefreshing={loading} />` stays visible and morphs smoothly once the response arrives, then store the response in `cacheRef.current[period]`.
   - Show the centered `<Spinner />` only when `loading && !data`.
   - If `error` occurs while `data` is already displayed, render the warning `<Alert>` above the chart with the `ลองใหม่` retry button.
3. Streamline the summary header above `<ViewHistoryInteractiveChart>`:
   - Top row: bold total (`{data.total.toLocaleString()} ครั้ง`) + compact peak chip on the right (`สูงสุด {formatChartDate(data.peak.date)} · {data.peak.views.toLocaleString()} ครั้ง`, or subtle muted text when no peak).
   - Subtitle row: `{formatChartDate(data.from)} ถึง {formatChartDate(data.to)} · เวลาไทย · {granularity}` + subtle hint `ชี้หรือแตะบนกราฟเพื่อดูยอดแต่ละช่วง`.
4. Keep the info `<Alert>` and collapsible `<details>ดูตารางข้อมูล</details>` cleanly below the chart.
5. Remove unused `dashboardSelectClass` import from `MangaViewHistory.tsx`.

- [ ] **Step 4: Run tests to verify both new and existing tests pass**

Run: `bun test __tests__/view-history-dialog.test.tsx __tests__/admin-overview-history.test.tsx`
Expected: PASS (both dialog tests and all sparkline tests pass untouched).

- [ ] **Step 5: Commit**

```bash
git add app/components/dashboard/MangaViewHistory.tsx __tests__/view-history-dialog.test.tsx
git commit -m "feat: upgrade HistoryDialog with GlassTabs, period cache, and smooth interactive chart"
```

---

### Task 4: Update Project Skill (`.agent/skills/magga-development/SKILL.md`)

**Files:**
- Modify: `.agent/skills/magga-development/SKILL.md`

**Interfaces:**
- Consumes: Actual versions and architecture from `package.json`, `AGENTS.md`, `app/components/ui/primitives/`, and `components/liquid-glass/`.
- Produces: Accurate up-to-date `magga-development` skill document.

- [ ] **Step 1: Update `.agent/skills/magga-development/SKILL.md`**

Update all outdated sections to match the current repository:
- Frontmatter description: replace `Material-UI v7` with `Tailwind CSS v4, custom UI primitives, and Liquid Glass UI`.
- Stack table:
  - Framework: `Next.js 16.5.1 (App Router)`
  - Runtime / Package Manager: `Bun 1.4.4`
  - React: `React 19.3.1`
  - Database: `PostgreSQL via pg + postgres drivers`
  - ORM: `Drizzle ORM 0.45.4`
  - Authentication: `Better Auth 1.7.30 (Credentials + Google OAuth)`
  - UI & Styling: `Tailwind CSS v4 + custom primitives (app/components/ui/primitives/) + Liquid Glass (components/liquid-glass/) + Lucide React`
  - Language: `TypeScript 6.0.3`
  - Storage: `Cloudflare R2 (@aws-sdk/client-s3)`
  - Deployment: `Vercel Hobby Plan`
- UI/UX checklist: replace MUI v7 checklist items with Tailwind v4 / custom primitives (`Modal`, `Alert`, `Spinner`, `Chip`, `MaggaGlassButton`, `GlassTabs`), note keeping `components/liquid-glass/` unmodified verbatim, and preserve strict No Purple Policy + `lib/design-tokens.ts` + CLS prevention.
- Form example: replace `import { TextField, Button } from "@mui/material"` and `/admin/manga` with Tailwind/native inputs (`dashboardTextFieldClass` / `MaggaGlassButton`) and `/dashboard/admin/manga`.
- File organization tree: update `app/admin/` → `app/dashboard/admin/`, include `app/components/dashboard/`, `app/components/ui/primitives/`, `components/liquid-glass/`, `__tests__/`.
- Helpful commands: add `bun run typecheck`, `bun run test`, `bun run version patch|minor|major`.
- Resources: replace MUI v7 Docs link with Tailwind CSS v4 Docs.

- [ ] **Step 2: Verify no stale MUI references remain in `magga-development/SKILL.md`**

Run: `git grep -n -i "mui\|material-ui\|16\.2\.6\|0\.45\.2\|1\.6\.9" .agent/skills/magga-development/SKILL.md`
Expected: Exit code 1 (no matches).

- [ ] **Step 3: Commit**

```bash
git add .agent/skills/magga-development/SKILL.md
git commit -m "docs: update magga-development skill to Tailwind v4, Liquid Glass, and current stack versions"
```

---

### Task 5: Version Bump & Full Verification

**Files:**
- Modify: `package.json`, `bun.lock` (via `bun run version minor`)

- [ ] **Step 1: Bump project minor version**

Run: `bun run version minor`
Expected: `package.json` and `bun.lock` updated to `3.5.0`.

- [ ] **Step 2: Run full validation suite**

Run:
- `bun run typecheck`
- `bun run lint`
- `bun run test`

Expected: All three commands exit with code 0 and zero errors.

- [ ] **Step 3: Commit version bump**

```bash
git add package.json bun.lock
git commit -m "chore: bump version to 3.5.0"
```
