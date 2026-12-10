# View History Full Chart Upgrade — Design Spec

**Date:** 2026-12-10  
**Scope:** Admin view-history detail modal (`HistoryDialog`) + project skill refresh (`.agent/skills/magga-development/SKILL.md`)

## Intent & Why

Admins inspecting a manga's view history in the full modal (`HistoryDialog`) currently cannot read exact view counts directly from the chart—the full SVG relies on browser-native `<title>` elements attached to 1–3px `<circle>` nodes and uses `preserveAspectRatio="none"`. Admins must scroll down and expand the data table to inspect individual days. Additionally, switching time periods clears `data` to `null`, unmounting the chart and flashing a centered `<Spinner />` on every change instead of smoothly resizing/morphing the chart line.

## Goals

1. **Direct interactive inspection on the full chart:** Hovering, dragging (touch), or stepping with keyboard arrow keys over the chart canvas snaps a vertical crosshair, highlights the active point, and displays a floating tooltip with exact date/time (or multi-day bucket range) and view count (`ครั้ง` or `ยังไม่มีข้อมูล`).
2. **Smooth period transitions without full-view resets:** Keep the current chart mounted while fetching a new period (displaying a subtle top loading bar instead of unmounting to a spinner), cache fetched periods per dialog session, and smoothly morph the SVG line, area fill, and Y-axis scale using `requestAnimationFrame` (respecting `prefers-reduced-motion`).
3. **One-click Liquid Glass period switcher:** Replace the `<select>` dropdown with Magga's existing `GlassTabs` (`components/liquid-glass/glass-tabs.tsx`) with Archive Gold (`#d97706`) sliding lens and compact labels (`วันนี้`, `7 วัน`, `30 วัน`, `90 วัน`, `1 ปี`, `ทั้งหมด`).
4. **Clearer chart readability:** Measure container width via `ResizeObserver` so the SVG uses true 1:1 aspect coordinates (round points, crisp strokes), render clean Y-axis tick labels alongside horizontal grid lines, and render multiple evenly spaced X-axis date ticks.
5. **Refresh outdated project skill:** Update `.agent/skills/magga-development/SKILL.md` to reflect the current stack (Next.js 16.5.1, React 19.3.1, Bun 1.4.4, Tailwind CSS v4, custom UI primitives + Liquid Glass instead of MUI v7, `app/dashboard/admin/`, `bun:test`).

## Non-Goals & Anti-Goals

- **Do NOT modify the small sparkline chart** rendered inside the admin overview/table button (`MangaViewHistory` default export / small `LineChart`). Existing sparkline geometry and tests in `__tests__/admin-overview-history.test.tsx` must remain untouched.
- **No new npm chart library dependencies** (keep bundle lightweight and aligned with `docs/manga-view-history.md`).
- **No purple/violet colors** (strict Archive Gold `#d97706` / `#f59e0b` and Charcoal dark surfaces from `lib/design-tokens.ts`).
- **Do NOT modify `components/liquid-glass/` files verbatim** (use `GlassTabs` via props/wrapper only).
- **No bridging unknown data gaps (`views === null`)**: gaps must remain disconnected segments and display `ยังไม่มีข้อมูล` when hovered.
- **No layout shift (CLS)**: chart container maintains a fixed height across loading, morphing, and period switches.

## Approaches Considered

1. **Custom Interactive SVG + Path Morphing (Selected):** Extract pure geometry/interpolation utilities (`view-history-chart.ts`) and a dedicated interactive full chart (`ViewHistoryInteractiveChart.tsx`) while keeping the small sparkline untouched. Zero dependencies, exact control over Archive Gold design tokens, accurate `views === null` gap handling, and smooth morphing across arbitrary point counts (7 → 24 → 30 → 90 → 365).
2. **Third-party charting library (Recharts / Chart.js / ECharts) (Rejected):** Adds substantial client bundle weight for a single admin modal, complicates gap-preserving morph animations across variable series lengths, and requires overriding defaults to match Charcoal + Archive Gold tokens.

## Key Design Decisions

- **Period tabs:** `<GlassTabs<HistoryPeriod>>` with `highlightClassName="bg-[#d97706]"` inside an `overflow-x-auto` container so all 6 tabs stay on one line on mobile and desktop.
- **Fallback table:** Keep the collapsible `<details>ดูตารางข้อมูล</details>` below the chart as a secondary reference for copy/accessibility.
- **Version bump:** Bump minor version via `bun run version minor` per `AGENTS.md` Version Bump Policy.
