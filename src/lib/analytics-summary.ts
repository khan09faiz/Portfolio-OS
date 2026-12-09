import type { Device } from "@/lib/view-tracking";

/** Pure aggregation of page-view rows for the analytics page. */

export type DailyViewCount = { date: string; views: number; visitors: number };
export type Breakdown<K extends string = string> = { key: K; count: number }[];

export type ViewRow = {
  createdAt: Date;
  visitorHash: string | null;
  referrerHost: string | null;
  device: string | null;
  country: string | null;
};

export const ANALYTICS_DAYS = 14;

/** Local-calendar-day key (not UTC), so a day boundary matches the server's clock. */
function dayKey(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function windowStart(now: Date): Date {
  const since = new Date(now);
  since.setDate(since.getDate() - (ANALYTICS_DAYS - 1));
  since.setHours(0, 0, 0, 0);
  return since;
}

function ranked(counts: Map<string, number>, limit: number): Breakdown {
  const rows = [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
  if (rows.length <= limit) return rows;
  const other = rows.slice(limit - 1).reduce((sum, r) => sum + r.count, 0);
  return [...rows.slice(0, limit - 1), { key: "Other", count: other }];
}

/**
 * Turns the window's raw view rows into the dashboard's numbers. Views from
 * before visitor details were collected (no visitorHash) count as views only.
 */
export function summarizeViews(rows: ViewRow[], now: Date) {
  const since = windowStart(now);
  const days = new Map<string, { views: number; visitors: Set<string> }>();
  for (let i = 0; i < ANALYTICS_DAYS; i++) {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    days.set(dayKey(d), { views: 0, visitors: new Set() });
  }

  const referrers = new Map<string, number>();
  const devices = new Map<string, number>();
  const countries = new Map<string, number>();
  let views = 0;
  let untracked = 0;

  for (const row of rows) {
    const day = days.get(dayKey(row.createdAt));
    if (!day) continue;
    views++;
    day.views++;
    if (!row.visitorHash) {
      untracked++;
      continue;
    }
    day.visitors.add(row.visitorHash);
    const ref = row.referrerHost ?? "Direct or unknown";
    referrers.set(ref, (referrers.get(ref) ?? 0) + 1);
    if (row.device) devices.set(row.device, (devices.get(row.device) ?? 0) + 1);
    if (row.country) countries.set(row.country, (countries.get(row.country) ?? 0) + 1);
  }

  const daily: DailyViewCount[] = [...days.entries()].map(([date, d]) => ({
    date,
    views: d.views,
    visitors: d.visitors.size,
  }));

  return {
    daily,
    views,
    /** Sum of daily unique visitors: someone visiting on 3 days counts 3 times. */
    visitors: daily.reduce((sum, d) => sum + d.visitors, 0),
    untracked,
    referrers: ranked(referrers, 6),
    devices: ranked(devices, 3) as Breakdown<Device>,
    countries: ranked(countries, 6),
  };
}
