import { describe, expect, it } from "bun:test";
import { deliverEvent } from "@/lib/event-transport";
const event = { eventId: "11111111-1111-4111-8111-111111111111", kind: "click" as const };

describe("event acknowledgement", () => {
  it("obeys the retry state machine for every sequence of three modeled outcomes", async () => {
    const outcomes = ["offline", 429, 503, 204, 400] as const;
    for (const first of outcomes) for (const second of outcomes) for (const third of outcomes) {
      const sequence = [first, second, third];
      const terminal = sequence.findIndex(outcome => outcome === 204 || outcome === 400);
      const attempts = terminal === -1 ? 3 : terminal + 1;
      const bodies: (BodyInit | null | undefined)[] = [];
      const waits: number[] = [];
      const acknowledged = await deliverEvent("/events", event, {
        fetcher: async (_url, options) => {
          const outcome = sequence[bodies.length];
          bodies.push(options.body);
          if (outcome === "offline") throw new Error("offline");
          return new Response(null, { status: outcome });
        },
        wait: async delay => { waits.push(delay); },
      });
      expect(acknowledged).toBe(sequence[terminal] === 204);
      expect(bodies).toEqual(Array.from({ length: attempts }, () => JSON.stringify(event)));
      expect(waits).toEqual([500, 1000].slice(0, attempts - 1));
    }
  });

  it("retries lost acknowledgements, rate limits and server failures with the original UUID", async () => {
    const bodies: string[] = [], waits: number[] = [];
    let attempt = 0;
    const fetcher = async (_url: string, options: RequestInit) => {
      bodies.push(options!.body as string);
      attempt++;
      if (attempt === 1) throw new Error("offline");
      return new Response(null, { status: attempt === 2 ? 429 : 204, headers: { "Retry-After": "2" } });
    };
    expect(await deliverEvent("/events", event, { fetcher, wait: async (delay) => { waits.push(delay); } })).toBe(true);
    expect(bodies).toEqual([JSON.stringify(event), JSON.stringify(event), JSON.stringify(event)]);
    expect(waits).toEqual([500, 2000]);
  });
  it("does not retry client validation or authorization failures", async () => {
    for (const status of [400, 401, 403, 404]) {
      let calls = 0;
      const fetcher = async () => { calls++; return new Response(null, { status }); };
      expect(await deliverEvent("/events", event, { fetcher })).toBe(false);
      expect(calls).toBe(1);
    }
  });
  it("bounds transient failures to three attempts", async () => {
    let calls = 0;
    const waits: number[] = [];
    const fetcher = async () => { calls++; return new Response(null, { status: 503 }); };
    expect(await deliverEvent("/events", event, { fetcher, wait: async (delay) => { waits.push(delay); } })).toBe(false);
    expect(calls).toBe(3);
    expect(waits).toEqual([500, 1000]);
  });
  it("does not retry before a long server Retry-After expires", async () => {
    let calls = 0;
    const fetcher = async () => { calls++; return new Response(null, { status: 429, headers: { "Retry-After": "3600" } }); };
    expect(await deliverEvent("/events", event, { fetcher })).toBe(false);
    expect(calls).toBe(1);
  });
  it("stops retries when the page visit changes", async () => {
    let active = true, calls = 0;
    const fetcher = async () => { calls++; return new Response(null, { status: 500 }); };
    expect(await deliverEvent("/events", event, { fetcher, isCurrent: () => active, wait: async () => { active = false; } })).toBe(false);
    expect(calls).toBe(1);
  });
});
