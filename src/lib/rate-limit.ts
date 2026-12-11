import { NextResponse } from "next/server";
import { clientIpFrom } from "@/lib/client-ip";

/**
 * Fixed-window, in-memory rate limiter. Good enough for a single server
 * process; for multiple instances, back this with Redis/Upstash instead.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  if (bucket.count >= limit) {
    const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
    return NextResponse.json(
      { error: `Too many requests. Try again in ${retryAfter}s.` },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }
  bucket.count += 1;
  return null;
}

export function clientIp(req: Request): string {
  return clientIpFrom(req.headers);
}
