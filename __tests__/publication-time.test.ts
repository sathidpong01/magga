import { expect, it } from "bun:test";
import { manga } from "@/db/schema";
import {
  formatScheduledPublication,
  fromLocalPublicationInput,
  normalizePublicationTimestamp,
  toLocalPublicationInput,
} from "@/lib/publication-time";

it("round trips a local minute to an absolute instant", () => {
  const local = "2099-01-01T19:30";
  const instant = fromLocalPublicationInput(local);
  expect(instant).not.toBeNull();
  expect(toLocalPublicationInput(instant!)).toBe(local);
  expect(Date.parse(instant!)).toBe(new Date(2099, 0, 1, 19, 30).getTime());
});
it("rejects invalid dates and offset-bearing values in a datetime-local field", () => {
  for (const value of ["", "invalid", "2099-02-30T12:00", "2099-01-01T24:00", "2099-01-01T19:30Z", "2099-01-01T19:30+07:00"])
    expect(fromLocalPublicationInput(value)).toBeNull();
});
it("normalizes Date objects and Postgres timestamptz strings to UTC ISO without server timezone shift", () => {
  const instant = new Date("2099-01-01T12:00:00.000Z");
  expect(normalizePublicationTimestamp(instant)).toBe("2099-01-01T12:00:00.000Z");
  expect(normalizePublicationTimestamp("2099-01-01 12:00:00+00")).toBe("2099-01-01T12:00:00.000Z");
  expect(normalizePublicationTimestamp("2099-01-01 19:00:00+07")).toBe("2099-01-01T12:00:00.000Z");
  expect(normalizePublicationTimestamp("2099-01-01 17:30:00+0530")).toBe("2099-01-01T12:00:00.000Z");
  expect(normalizePublicationTimestamp("2099-01-01 12:00:00.123456+00")).toBe("2099-01-01T12:00:00.123Z");

  // Simulate postgres-js returning a Date object to Drizzle on a non-UTC server.
  const mapped = manga.scheduledPublishAt.mapFromDriverValue(instant);
  expect(mapped).toBe("2099-01-01T12:00:00.000Z");
  expect(Date.parse(String(mapped))).toBe(instant.getTime());
});
it("formats scheduled timestamps with year and safely falls back on invalid time zones", () => {
  const bangkok = formatScheduledPublication("2099-01-01T12:30:00.000Z", "Asia/Bangkok");
  expect(bangkok).not.toBeNull();
  expect(bangkok!.zoneLabel).toBe("เวลาไทย");
  expect(bangkok!.formatted).toContain("19:30");
  expect(bangkok!.formatted).toMatch(/\d{2}/);

  const tokyo = formatScheduledPublication("2099-01-01T12:30:00.000Z", "Asia/Tokyo");
  expect(tokyo?.zoneLabel).toBe("Asia/Tokyo");
  expect(tokyo?.formatted).toContain("21:30");

  const fallback = formatScheduledPublication("2099-01-01T12:30:00.000Z", "Mars/Olympus");
  expect(fallback?.zoneLabel).toBe("เวลาไทย");
  expect(fallback?.formatted).toContain("19:30");
});
