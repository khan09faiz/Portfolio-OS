/**
 * Where to send someone after they log in or sign up. Only same-site paths are
 * allowed, so a crafted ?next= link can't bounce people to another website.
 */
export function safeNext(value: string | string[] | null | undefined, fallback = "/dashboard"): string {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\")) return fallback;
  return v;
}
