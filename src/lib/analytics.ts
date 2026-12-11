import { createHash, randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { clientIpFrom } from "@/lib/client-ip";

/**
 * Self-hosted, privacy-friendly analytics (no third-party scripts, no cost).
 *
 * - No IP addresses are stored. A visitor is a hash of IP + browser + a salt
 *   that changes daily, so we can count unique visitors per day but can't
 *   follow anyone across days.
 * - Bots, link-preview crawlers and the owner's own visits aren't counted.
 * - One row per visit: reloads within 30 minutes reuse the same row.
 * - The live page reports engagement (time, scroll, sections, clicks) when
 *   the visitor leaves; a visit that lasted < 10s with no click is a bounce.
 */

const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|slack|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python-requests|httpclient|axios|node-fetch/i;
const VISIT_WINDOW_MS = 30 * 60_000;
export const ENGAGED_AFTER_MS = 10_000;

export type VisitInfo = { ip: string; userAgent: string; referer: string | null; host: string | null; country: string | null };

export function visitInfo(h: Headers): VisitInfo {
  return {
    ip: clientIpFrom(h),
    userAgent: h.get("user-agent") ?? "",
    referer: h.get("referer"),
    host: h.get("host"),
    country: h.get("x-vercel-ip-country") || h.get("cf-ipcountry") || null,
  };
}

export const isBot = (ua: string) => !ua || BOT_RE.test(ua);

function dayKey(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function visitorHash(v: VisitInfo): string {
  return createHash("sha256")
    .update(`${process.env.AUTH_SECRET ?? ""}|${dayKey(new Date())}|${v.ip}|${v.userAgent}`)
    .digest("hex")
    .slice(0, 24);
}

function deviceOf(ua: string): string {
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(ua)) return "Tablet";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return "Mobile";
  return "Desktop";
}

function browserOf(ua: string): string {
  if (/edg\//i.test(ua)) return "Edge";
  if (/opr\/|opera/i.test(ua)) return "Opera";
  if (/samsungbrowser/i.test(ua)) return "Samsung Internet";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/safari/i.test(ua)) return "Safari";
  return "Other";
}

function osOf(ua: string): string {
  if (/windows/i.test(ua)) return "Windows";
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/mac os|macintosh/i.test(ua)) return "macOS";
  if (/android/i.test(ua)) return "Android";
  if (/cros/i.test(ua)) return "ChromeOS";
  if (/linux/i.test(ua)) return "Linux";
  return "Other";
}

function referrerHost(v: VisitInfo): string | null {
  if (!v.referer) return null;
  try {
    const host = new URL(v.referer).hostname.replace(/^www\./, "").replace(/^(?:m|l|lm)\.(?=linkedin|facebook)/, "");
    const own = (v.host ?? "").split(":")[0].replace(/^www\./, "");
    if (!host || host === own) return null;
    if (host === "t.co") return "x.com";
    if (host === "lnkd.in") return "linkedin.com";
    return host.slice(0, 100);
  } catch {
    return null;
  }
}

/**
 * Called during render: decides which visit this page load belongs to, so
 * the page can report engagement against it. Returns null for bots.
 */
export async function prepareVisit(portfolioId: string, v: VisitInfo): Promise<{ viewId: string; isNew: boolean } | null> {
  if (isBot(v.userAgent)) return null;
  const recent = await prisma.portfolioPageView
    .findFirst({
      where: { portfolioId, visitorHash: visitorHash(v), createdAt: { gte: new Date(Date.now() - VISIT_WINDOW_MS) } },
      select: { id: true },
      orderBy: { createdAt: "desc" },
    })
    .catch(() => null);
  return recent ? { viewId: recent.id, isNew: false } : { viewId: randomUUID(), isNew: true };
}

/** Called after the response: store a new visit. Never throws. */
export async function saveVisit(viewId: string, portfolioId: string, v: VisitInfo): Promise<void> {
  await prisma.portfolioPageView
    .create({
      data: {
        id: viewId,
        portfolioId,
        visitorHash: visitorHash(v),
        referrer: referrerHost(v),
        device: deviceOf(v.userAgent),
        browser: browserOf(v.userAgent),
        os: osOf(v.userAgent),
        country: v.country?.slice(0, 2).toUpperCase() ?? null,
      },
    })
    .catch(() => {});
}

/** Look up a visit that this requester is allowed to update (same visitor, recent, live site). */
async function ownVisit(viewId: string, portfolioId: string, v: VisitInfo) {
  const row = await prisma.portfolioPageView.findUnique({ where: { id: viewId } }).catch(() => null);
  if (!row || row.portfolioId !== portfolioId) return null;
  if (row.visitorHash !== visitorHash(v)) return null;
  if (Date.now() - row.createdAt.getTime() > 2 * 60 * 60_000) return null;
  return row;
}

export async function recordEngagement(
  portfolioId: string,
  viewId: string,
  data: { ms: number; scroll: number; sections: string[] },
  v: VisitInfo
): Promise<void> {
  const row = await ownVisit(viewId, portfolioId, v);
  if (!row) return;
  const ms = Math.max(row.durationMs ?? 0, Math.min(Math.max(0, Math.round(data.ms)), VISIT_WINDOW_MS));
  const scroll = Math.max(row.scrollDepth ?? 0, Math.min(100, Math.max(0, Math.round(data.scroll))));
  const sections = new Set([...(row.sections?.split(",").filter(Boolean) ?? []), ...data.sections]);
  await prisma.portfolioPageView
    .update({
      where: { id: viewId },
      data: {
        durationMs: ms,
        scrollDepth: scroll,
        sections: [...sections].slice(0, 12).join(",") || null,
        engaged: row.engaged || ms >= ENGAGED_AFTER_MS,
      },
    })
    .catch(() => {});
}

export const CLICK_TARGETS = ["email", "linkedin", "github", "twitter", "website", "resume", "project", "other"] as const;
export type ClickTarget = (typeof CLICK_TARGETS)[number];

export async function recordClick(portfolioId: string, target: ClickTarget, v: VisitInfo, viewId?: string): Promise<void> {
  if (isBot(v.userAgent)) return;
  await prisma.portfolioEvent.create({ data: { portfolioId, kind: "click", target, visitorHash: visitorHash(v) } }).catch(() => {});
  if (viewId && (await ownVisit(viewId, portfolioId, v))) {
    await prisma.portfolioPageView.update({ where: { id: viewId }, data: { engaged: true } }).catch(() => {});
  }
}

// ------------------------------------------------------------- reporting

export type DailyViewCount = { date: string; count: number; visitors: number };
export type Ranked = { label: string; count: number };

function rank(values: (string | null)[], fallback: string, limit = 6): Ranked[] {
  const m = new Map<string, number>();
  for (const v of values) m.set(v ?? fallback, (m.get(v ?? fallback) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([label, count]) => ({ label, count }));
}

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

type Row = { createdAt: Date; visitorHash: string | null; engaged: boolean; durationMs: number | null };
const uniqueVisitors = (rows: Row[]) => new Set(rows.map((r) => `${dayKey(r.createdAt)}:${r.visitorHash ?? r.createdAt.getTime()}`)).size;
const bounceOf = (rows: Row[]) => (rows.length ? Math.round((rows.filter((r) => !r.engaged).length / rows.length) * 100) : null);

export type PortfolioAnalytics = {
  days: number;
  daily: DailyViewCount[];
  views: number;
  visitors: number;
  prevViews: number;
  prevVisitors: number;
  bounceRate: number | null;
  prevBounceRate: number | null;
  medianSeconds: number | null;
  avgScroll: number | null;
  liveNow: number;
  total: number;
  referrers: Ranked[];
  devices: Ranked[];
  browsers: Ranked[];
  oses: Ranked[];
  countries: Ranked[];
  clicks: Ranked[];
  clickTotal: number;
  /** Share of tracked visits that reached each section (0–100). */
  sections: Ranked[];
};

export async function getPortfolioAnalytics(portfolioId: string, days = 30): Promise<PortfolioAnalytics> {
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);
  const prevStart = new Date(start);
  prevStart.setDate(prevStart.getDate() - days);

  const [total, rows, prevRows, events, liveNow] = await Promise.all([
    prisma.portfolioPageView.count({ where: { portfolioId } }),
    prisma.portfolioPageView.findMany({
      where: { portfolioId, createdAt: { gte: start } },
      select: { createdAt: true, visitorHash: true, referrer: true, device: true, browser: true, os: true, country: true, engaged: true, durationMs: true, scrollDepth: true, sections: true },
    }),
    prisma.portfolioPageView.findMany({
      where: { portfolioId, createdAt: { gte: prevStart, lt: start } },
      select: { createdAt: true, visitorHash: true, engaged: true, durationMs: true },
    }),
    prisma.portfolioEvent.findMany({ where: { portfolioId, createdAt: { gte: start } }, select: { target: true } }),
    prisma.portfolioPageView.count({ where: { portfolioId, createdAt: { gte: new Date(Date.now() - 5 * 60_000) } } }),
  ]);

  const byDay = new Map<string, Row[]>();
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    byDay.set(dayKey(d), []);
  }
  for (const r of rows) byDay.get(dayKey(r.createdAt))?.push(r);

  const tracked = rows.filter((r) => r.durationMs !== null);
  const sectionCounts = new Map<string, number>();
  for (const r of tracked) for (const s of r.sections?.split(",").filter(Boolean) ?? []) sectionCounts.set(s, (sectionCounts.get(s) ?? 0) + 1);
  const med = median(tracked.map((r) => r.durationMs!));
  const scrolls = rows.filter((r) => r.scrollDepth !== null).map((r) => r.scrollDepth!);

  return {
    days,
    daily: [...byDay.entries()].map(([date, list]) => ({ date, count: list.length, visitors: uniqueVisitors(list) })),
    views: rows.length,
    visitors: uniqueVisitors(rows),
    prevViews: prevRows.length,
    prevVisitors: uniqueVisitors(prevRows),
    bounceRate: bounceOf(rows),
    prevBounceRate: bounceOf(prevRows),
    medianSeconds: med === null ? null : Math.round(med / 1000),
    avgScroll: scrolls.length ? Math.round(scrolls.reduce((a, b) => a + b, 0) / scrolls.length) : null,
    liveNow,
    total,
    referrers: rank(rows.map((r) => r.referrer), "Direct / unknown"),
    devices: rank(rows.map((r) => r.device), "Unknown", 3),
    browsers: rank(rows.map((r) => r.browser), "Other"),
    oses: rank(rows.map((r) => r.os), "Other"),
    countries: rank(rows.filter((r) => r.country).map((r) => r.country), "Unknown"),
    clicks: rank(events.map((e) => e.target), "other", 8),
    clickTotal: events.length,
    sections: tracked.length
      ? [...sectionCounts.entries()]
          .map(([label, n]) => ({ label, count: Math.round((n / tracked.length) * 100) }))
          .sort((a, b) => b.count - a.count)
      : [],
  };
}
