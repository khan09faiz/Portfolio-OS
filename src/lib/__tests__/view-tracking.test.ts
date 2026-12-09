import { describe, expect, it } from "vitest";
import { classifyView, deviceFromUserAgent, isBot, referrerHostFrom, utcDay, visitorHash, type RequestInfo } from "@/lib/view-tracking";

const UA = {
  chrome: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  ipad: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  androidPhone: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  androidTablet: "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  linkedinApp: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [LinkedInApp]/9.30.1",
  instagramApp: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0",
};

describe("isBot", () => {
  it.each([
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)",
    "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
    "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
    "Twitterbot/1.0",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "WhatsApp/2.23.20.0 A",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0.0.0 Safari/537.36",
    "curl/8.4.0",
    "python-requests/2.31.0",
    "node-fetch/1.0",
    "",
  ])("flags %s", (ua) => expect(isBot(ua)).toBe(true));

  it("flags a missing user agent", () => expect(isBot(null)).toBe(true));

  it.each(Object.entries(UA))("lets real browsers through (%s), including in-app browsers", (_name, ua) => {
    expect(isBot(ua)).toBe(false);
  });
});

describe("deviceFromUserAgent", () => {
  it("tells desktops, phones and tablets apart", () => {
    expect(deviceFromUserAgent(UA.chrome)).toBe("desktop");
    expect(deviceFromUserAgent(UA.iphone)).toBe("mobile");
    expect(deviceFromUserAgent(UA.androidPhone)).toBe("mobile");
    expect(deviceFromUserAgent(UA.ipad)).toBe("tablet");
    expect(deviceFromUserAgent(UA.androidTablet)).toBe("tablet");
  });
});

describe("referrerHostFrom", () => {
  const own = ["portfolioos.com", "jane.dev"];

  it("keeps the referring host, without www.", () => {
    expect(referrerHostFrom("https://www.linkedin.com/feed/", own)).toBe("linkedin.com");
    expect(referrerHostFrom("https://news.ycombinator.com/item?id=1", own)).toBe("news.ycombinator.com");
  });

  it("drops self-referrals, direct visits and junk", () => {
    expect(referrerHostFrom("https://www.portfolioos.com/dashboard", own)).toBeNull();
    expect(referrerHostFrom("https://jane.dev/", own)).toBeNull();
    expect(referrerHostFrom(null, own)).toBeNull();
    expect(referrerHostFrom("not a url", own)).toBeNull();
    expect(referrerHostFrom("android-app://com.linkedin.android/", own)).toBeNull();
  });
});

describe("visitorHash", () => {
  const base = { secret: "s", day: "2026-12-09", portfolioId: "p1", ip: "203.0.113.7", userAgent: UA.chrome };

  it("is stable for the same visitor on the same day", () => {
    expect(visitorHash(base)).toBe(visitorHash({ ...base }));
    expect(visitorHash(base)).toMatch(/^[0-9a-f]{32}$/);
  });

  it("changes across days, portfolios and secrets, so it can't track people", () => {
    const h = visitorHash(base);
    expect(visitorHash({ ...base, day: "2026-12-10" })).not.toBe(h);
    expect(visitorHash({ ...base, portfolioId: "p2" })).not.toBe(h);
    expect(visitorHash({ ...base, secret: "t" })).not.toBe(h);
  });

  it("never contains the IP", () => {
    expect(visitorHash(base)).not.toContain("203");
  });
});

describe("classifyView", () => {
  const req: RequestInfo = {
    userAgent: UA.iphone,
    referer: "https://www.linkedin.com/",
    ip: "203.0.113.7",
    country: "in",
    purpose: null,
  };
  const opts = { portfolioId: "p1", viewerIsOwner: false, ownHosts: ["portfolioos.com"], secret: "s", now: new Date("2026-12-09T12:00:00Z") };

  it("records a real visit", () => {
    const view = classifyView(req, opts);
    expect(view).toMatchObject({ referrerHost: "linkedin.com", device: "mobile", country: "IN" });
    expect(view?.visitorHash).toHaveLength(32);
  });

  it("skips the owner, bots and prefetches", () => {
    expect(classifyView(req, { ...opts, viewerIsOwner: true })).toBeNull();
    expect(classifyView({ ...req, userAgent: "Twitterbot/1.0" }, opts)).toBeNull();
    expect(classifyView({ ...req, purpose: "prefetch;prerender" }, opts)).toBeNull();
  });

  it("ignores unknown country placeholders", () => {
    expect(classifyView({ ...req, country: "XX" }, opts)?.country).toBeNull();
    expect(classifyView({ ...req, country: "nope" }, opts)?.country).toBeNull();
  });

  it("rotates the hash at the UTC day boundary", () => {
    expect(utcDay(new Date("2026-12-09T23:59:59Z"))).toBe("2026-12-09");
    const late = classifyView(req, { ...opts, now: new Date("2026-12-09T23:59:00Z") });
    const early = classifyView(req, { ...opts, now: new Date("2026-12-10T00:01:00Z") });
    expect(late?.visitorHash).not.toBe(early?.visitorHash);
  });
});
