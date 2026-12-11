import Link from "next/link";
import Logo from "@/components/site/logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Templates", href: "/templates" },
      { label: "Community designs", href: "/community" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Pricing", href: "/#pricing" },
      { label: "Questions", href: "/#faq" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Help center", href: "/help" },
      { label: "Getting started", href: "/help#topic-start" },
      { label: "Putting your site online", href: "/help#topic-deploy" },
      { label: "Analytics and privacy", href: "/help#topic-analytics" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Dashboard", href: "/dashboard" },
      { label: "Create a portfolio", href: "/signup" },
      { label: "Log in", href: "/login" },
      { label: "Forgot password", href: "/forgot-password" },
    ],
  },
];

export default function MarketingFooter() {
  return (
    <footer className="border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-3 text-sm text-neutral-600">
            Turn your resume into a personal website, for any career. Free, with no code and nothing made up.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-sm font-semibold text-neutral-900">{col.title}</h2>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-neutral-600 hover:text-neutral-900">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-neutral-200">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-neutral-500 sm:px-6">© {new Date().getFullYear()} Portfolio OS</p>
      </div>
    </footer>
  );
}
