const DEFAULT_PUBLICATION_TIME_ZONE = "Asia/Bangkok";

/** Normalize Postgres timestamptz strings (e.g. "2026-12-10 12:00:00+00") or Dates to UTC ISO-8601. */
export function normalizePublicationTimestamp(value: string | Date): string {
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? value.toISOString() : "";
  }
  const trimmed = value.trim();
  if (!trimmed) return "";
  const isoCandidate = /^\d{4}-\d{2}-\d{2} /.test(trimmed)
    ? trimmed
        .replace(" ", "T")
        .replace(/([+-]\d{2})(?::?(\d{2}))?$/, (_, hours: string, minutes?: string) => `${hours}:${minutes ?? "00"}`)
    : trimmed;
  const date = new Date(isoCandidate);
  return Number.isFinite(date.getTime()) ? date.toISOString() : "";
}

/** datetime-local values use the admin browser's time zone, never the server's zone. */
export function toLocalPublicationInput(value: string) {
  const normalized = normalizePublicationTimestamp(value);
  const date = new Date(normalized || value);
  if (!Number.isFinite(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromLocalPublicationInput(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(value);
  // Reject nonexistent local times (including DST gaps) instead of silently shifting them.
  return toLocalPublicationInput(value) === value ? date.toISOString() : null;
}

export function formatScheduledPublication(
  value: string,
  timeZone?: string | null,
): { formatted: string; zoneLabel: string } | null {
  const normalized = normalizePublicationTimestamp(value);
  if (!normalized) return null;
  const date = new Date(normalized);
  const requestedZone = timeZone?.trim() || DEFAULT_PUBLICATION_TIME_ZONE;
  let resolvedZone = requestedZone;
  try {
    new Intl.DateTimeFormat("th-TH", { timeZone: resolvedZone });
  } catch {
    resolvedZone = DEFAULT_PUBLICATION_TIME_ZONE;
  }
  const formatted = new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: resolvedZone,
  }).format(date);
  return {
    formatted,
    zoneLabel:
      resolvedZone === DEFAULT_PUBLICATION_TIME_ZONE
        ? "เวลาไทย"
        : resolvedZone,
  };
}
