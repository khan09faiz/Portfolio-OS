import { createHash } from "node:crypto";

/**
 * Decides whether a public page request is a real visit worth counting, and
 * what to record about it. Pure, so it can be unit-tested; the request-reading
 * and database write live in analytics.ts.
 *
 * Privacy: no IP address or user agent is stored. Visitors are counted with a
 * hash of (secret, day, portfolio, IP, user agent) that changes every day and
 * differs per portfolio, so it can't follow anyone across days or sites.
 */

export type Device = "desktop" | "mobile" | "tablet";

export type RequestInfo = {
  userAgent: string | null;
  referer: string | null;
  ip: string | null;
  country: string | null;
  /**
   * Sec-Purpose / Purpose: set by browsers on speculative loads (prefetch,
   * prerender). Next.js's own router prefetches never reach the page render.
   */
  purpose: string | null;
};

export type RecordedView = {
  visitorHash: string;
  referrerHost: string | null;
  device: Device;
  country: string | null;
};

// Crawlers, link-preview fetchers, monitors and HTTP libraries. Most crawlers
// say "bot" (Googlebot, LinkedInBot, Slackbot-LinkExpanding, Discordbot…).
// App names alone (LinkedIn, Pinterest, Instagram…) are deliberately absent:
// their in-app browsers carry real visitors.
const BOT_PATTERN =
  /bot\b|crawl|spider|slurp|archiver|facebookexternalhit|facebookcatalog|embedly|outbrain|vkshare|w3c_validator|whatsapp\/|preview|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|curl\/|wget|python-|aiohttp|httpx|go-http-client|okhttp|java\/|node-fetch|undici|axios|postman|insomnia/i;

export function isBot(userAgent: string | null): boolean {
  if (!userAgent || userAgent.length < 10) return true;
  return BOT_PATTERN.test(userAgent);
}

export function deviceFromUserAgent(userAgent: string): Device {
  if (/ipad|tablet|kindle|silk|playbook|android(?!.*mobile)/i.test(userAgent)) return "tablet";
  if (/mobi|iphone|ipod|android|windows phone|blackberry|opera mini/i.test(userAgent)) return "mobile";
  return "desktop";
}

/** The referring site's host without "www.", or null for direct visits and self-referrals. */
export function referrerHostFrom(referer: string | null, ownHosts: string[]): string | null {
  if (!referer) return null;
  let host: string;
  try {
    const url = new URL(referer);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    host = url.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
  const own = ownHosts.map((h) => h.split(":")[0].toLowerCase().replace(/^www\./, ""));
  if (own.includes(host)) return null;
  return host.slice(0, 120);
}

export function visitorHash(parts: { secret: string; day: string; portfolioId: string; ip: string; userAgent: string }): string {
  return createHash("sha256")
    .update([parts.secret, parts.day, parts.portfolioId, parts.ip, parts.userAgent].join("|"))
    .digest("hex")
    .slice(0, 32);
}

/** UTC calendar day, used only to rotate the visitor hash. */
export function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function classifyView(
  req: RequestInfo,
  opts: { portfolioId: string; viewerIsOwner: boolean; ownHosts: string[]; secret: string; now?: Date }
): RecordedView | null {
  if (opts.viewerIsOwner) return null;
  if (/prefetch|prerender/i.test(req.purpose ?? "")) return null;
  if (isBot(req.userAgent)) return null;
  const userAgent = req.userAgent!;

  const country = req.country && /^[A-Z]{2}$/i.test(req.country) && req.country.toUpperCase() !== "XX"
    ? req.country.toUpperCase()
    : null;

  return {
    visitorHash: visitorHash({
      secret: opts.secret,
      day: utcDay(opts.now ?? new Date()),
      portfolioId: opts.portfolioId,
      ip: req.ip ?? "unknown",
      userAgent,
    }),
    referrerHost: referrerHostFrom(req.referer, opts.ownHosts),
    device: deviceFromUserAgent(userAgent),
    country,
  };
}
