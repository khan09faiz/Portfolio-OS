import { NextRequest, NextResponse } from "next/server";
import { isAppHost } from "@/lib/hosts";

/**
 * Routes requests whose Host header is a visitor's own custom domain to the
 * custom-domain renderer. Everything else (the app's own domain, localhost,
 * preview deployments) passes through untouched.
 *
 * The renderer only serves domains whose ownership has been verified with a
 * DNS TXT record (see src/lib/domain-verification.ts); unverified or unknown
 * hosts get a 404.
 */
export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();

  if (isAppHost(host) || req.nextUrl.pathname.startsWith("/sites/")) {
    return NextResponse.next();
  }

  const url = req.nextUrl.clone();
  url.pathname = `/sites/${host}${url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next|favicon.ico|sites/).*)"],
};
