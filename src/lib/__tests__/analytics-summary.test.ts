import { describe, expect, it } from "vitest";
import { ANALYTICS_DAYS, summarizeViews, windowStart, type ViewRow } from "@/lib/analytics-summary";

const now = new Date(2026, 11, 9, 15, 0, 0); // local time, Dec 9
const at = (daysAgo: number, hour = 12) => new Date(2026, 11, 9 - daysAgo, hour);
const view = (daysAgo: number, visitorHash: string | null, extra: Partial<ViewRow> = {}): ViewRow => ({
  createdAt: at(daysAgo),
  visitorHash,
  referrerHost: null,
  device: "desktop",
  country: null,
  ...extra,
});

describe("summarizeViews", () => {
  it("always returns one entry per day in the window, oldest first", () => {
    const { daily } = summarizeViews([], now);
    expect(daily).toHaveLength(ANALYTICS_DAYS);
    expect(daily[0].date).toBe("2026-11-26");
    expect(daily.at(-1)!.date).toBe("2026-12-09");
    expect(windowStart(now)).toEqual(new Date(2026, 10, 26, 0, 0, 0, 0));
  });

  it("counts views per day and unique visitors per day", () => {
    const s = summarizeViews([view(0, "a"), view(0, "a"), view(0, "b"), view(1, "a")], now);
    expect(s.daily.at(-1)).toEqual({ date: "2026-12-09", views: 3, visitors: 2 });
    expect(s.daily.at(-2)).toEqual({ date: "2026-12-08", views: 1, visitors: 1 });
    expect(s.views).toBe(4);
    expect(s.visitors).toBe(3);
  });

  it("counts legacy views without visitor details as views only", () => {
    const s = summarizeViews([view(0, null, { device: null }), view(0, "a")], now);
    expect(s.views).toBe(2);
    expect(s.visitors).toBe(1);
    expect(s.untracked).toBe(1);
    expect(s.devices).toEqual([{ key: "desktop", count: 1 }]);
  });

  it("ignores rows outside the window", () => {
    expect(summarizeViews([view(ANALYTICS_DAYS, "a")], now).views).toBe(0);
  });

  it("ranks referrers, labels direct visits, and folds the tail into Other", () => {
    const rows = [
      ...Array.from({ length: 5 }, () => view(0, "x", { referrerHost: "linkedin.com" })),
      ...Array.from({ length: 3 }, () => view(0, "x")),
      ...["a.com", "b.com", "c.com", "d.com", "e.com", "f.com"].map((r) => view(0, "x", { referrerHost: r })),
    ];
    const { referrers } = summarizeViews(rows, now);
    expect(referrers[0]).toEqual({ key: "linkedin.com", count: 5 });
    expect(referrers[1]).toEqual({ key: "Direct or unknown", count: 3 });
    expect(referrers).toHaveLength(6);
    expect(referrers.at(-1)).toEqual({ key: "Other", count: 3 }); // d, e, f
    expect(referrers.reduce((n, r) => n + r.count, 0)).toBe(rows.length);
  });
});
