/**
 * True for hosts that belong to this app itself (its own domain, www., Vercel
 * preview URLs, localhost) rather than to a visitor's custom domain. Ports are
 * ignored.
 */
export function isAppHost(host: string, appHost = process.env.APP_HOST || "localhost"): boolean {
  const h = host.split(":")[0].toLowerCase();
  const app = appHost.split(":")[0].toLowerCase();
  return h === app || h === `www.${app}` || h.endsWith(".vercel.app") || h === "localhost";
}
