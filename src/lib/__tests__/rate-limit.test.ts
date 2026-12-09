import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clientIp, rateLimit } from "@/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("allows up to the limit, then returns a 429 with Retry-After", async () => {
    const key = `test:${Math.random()}`;
    expect(rateLimit(key, 2, 60_000)).toBeNull();
    expect(rateLimit(key, 2, 60_000)).toBeNull();
    const blocked = rateLimit(key, 2, 60_000);
    expect(blocked?.status).toBe(429);
    expect(blocked?.headers.get("Retry-After")).toBe("60");
    expect((await blocked!.json()).error).toMatch(/Too many requests/);
  });

  it("resets after the window", () => {
    const key = `test:${Math.random()}`;
    rateLimit(key, 1, 1_000);
    expect(rateLimit(key, 1, 1_000)).not.toBeNull();
    vi.advanceTimersByTime(1_001);
    expect(rateLimit(key, 1, 1_000)).toBeNull();
  });

  it("keeps separate keys separate", () => {
    const a = `test:${Math.random()}`;
    const b = `test:${Math.random()}`;
    rateLimit(a, 1, 60_000);
    expect(rateLimit(b, 1, 60_000)).toBeNull();
  });
});

describe("clientIp", () => {
  it("takes the first X-Forwarded-For hop", () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" } });
    expect(clientIp(req)).toBe("203.0.113.7");
  });

  it("falls back to a fixed key", () => {
    expect(clientIp(new Request("http://x"))).toBe("local");
  });
});
