import { NextRequest, NextResponse } from "next/server";

/**
 * Routes requests whose Host header is a visitor's own custom domain to the
 * custom-domain renderer. Everything else (the app's own domain, localhost,
 * preview deployments) passes through untouched.
 *
 * This makes custom domains actually work once DNS points at this
 * deployment — it does not perform domain ownership verification, which
 * would need its own flow (e.g. a TXT record check) before going live.
 */
export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || "").split(":")[0];
  const appHost = (process.env.APP_HOST || "localhost").split(":")[0];

  const isAppHost =
    host === appHost ||
    host === `www.${appHost}` ||
    host.endsWith(".vercel.app") ||
    host === "localhost";

  if (isAppHost || req.nextUrl.pathname.startsWith("/sites/")) {
    return NextResponse.next();
  }

  const url = req.nextUrl.clone();
  url.pathname = `/sites/${host}${url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next|favicon.ico|sites/).*)"],
};
