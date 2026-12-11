/**
 * The visitor's real IP address, for rate limits and unique-visitor counts.
 *
 * Headers like X-Forwarded-For can be typed by anyone, so which one to trust
 * depends on what sits in front of the app. Set CLIENT_IP_HEADER to the
 * header your proxy *overwrites* on every request:
 *
 *   Cloudflare (incl. Cloudflare Tunnel)  CLIENT_IP_HEADER=cf-connecting-ip
 *   Vercel                                CLIENT_IP_HEADER=x-real-ip
 *   nginx / Caddy with real-ip set up     CLIENT_IP_HEADER=x-real-ip
 *   Fly.io                                CLIENT_IP_HEADER=fly-client-ip
 *
 * Without it we use the *last* X-Forwarded-For entry — the one added by the
 * closest proxy — rather than the first, which the visitor controls. Only
 * one IP is ever used per request, and it's never stored (see analytics.ts).
 */
export function clientIpFrom(h: Headers): string {
  const configured = process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
  if (configured) {
    const v = h.get(configured)?.split(",")[0].trim();
    if (v) return v.slice(0, 64);
  }
  const chain = h.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  return (chain[chain.length - 1] || h.get("x-real-ip") || "unknown").slice(0, 64);
}
