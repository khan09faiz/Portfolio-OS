import Link from "next/link";
import clsx from "clsx";
import { currentUserId } from "@/lib/auth";
import { buttonClass } from "@/components/ui/button";
import ThemeToggle from "@/components/ui/theme-toggle";
import Logo from "@/components/site/logo";

const NAV = [
  { id: "templates", label: "Templates", href: "/templates" },
  { id: "community", label: "Community", href: "/community" },
  { id: "how", label: "How it works", href: "/#how-it-works" },
  { id: "pricing", label: "Pricing", href: "/#pricing" },
  { id: "help", label: "Help", href: "/help" },
] as const;

export type MarketingNavId = (typeof NAV)[number]["id"];

/**
 * Header for the public pages (home, templates, help). Signed-in people get a
 * straight "Dashboard" button instead of log in / sign up.
 */
export default async function MarketingHeader({ active }: { active?: MarketingNavId }) {
  const signedIn = Boolean(await currentUserId().catch(() => null));
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo href={signedIn ? "/dashboard" : "/"} />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={active === item.id ? "page" : undefined}
              className={clsx(
                "rounded-md px-3 py-2 text-sm transition-colors",
                active === item.id ? "font-medium text-neutral-900" : "text-neutral-600 hover:text-neutral-900"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden sm:flex" />
          {signedIn ? (
            <Link href="/dashboard" className={buttonClass({ size: "sm" })}>Dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="hidden rounded-md px-2 py-1.5 text-sm font-medium text-neutral-700 hover:text-neutral-900 sm:block">
                Log in
              </Link>
              <Link href="/signup" className={buttonClass({ size: "sm", className: "whitespace-nowrap" })}>Get started free</Link>
            </>
          )}
          {/* Small screens: the same links in a disclosure menu (works without JavaScript). */}
          <details className="group relative md:hidden">
            <summary className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-md border border-neutral-200 text-neutral-700 [&::-webkit-details-marker]:hidden" aria-label="Menu">
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </summary>
            <div className="absolute right-0 top-10 w-56 rounded-xl border border-neutral-200 bg-white p-2 shadow-lg">
              {NAV.map((item) => (
                <Link key={item.id} href={item.href} className="block rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100">
                  {item.label}
                </Link>
              ))}
              {!signedIn && (
                <Link href="/login" className="block rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100">Log in</Link>
              )}
              <div className="mt-1 border-t border-neutral-200 px-3 pt-3 pb-1">
                <ThemeToggle />
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
