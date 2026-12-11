import Link from "next/link";
import clsx from "clsx";
import { prisma } from "@/lib/prisma";
import { appUrl } from "@/lib/app-url";
import { signOutAction } from "@/lib/actions";
import { HELP_ARTICLES, HELP_TOPICS } from "@/lib/help";
import { isAdmin } from "@/lib/admin";
import Logo from "@/components/site/logo";
import CommandMenu, { type CommandItem } from "@/components/site/command-menu";
import UserMenu from "@/components/site/user-menu";

const NAV = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard" },
  { id: "templates", label: "Templates", href: "/templates" },
  { id: "community", label: "Community", href: "/community" },
  { id: "help", label: "Help", href: "/help" },
] as const;

export type AppNavId = (typeof NAV)[number]["id"];

/**
 * Header for every signed-in page: logo back to the dashboard, the main
 * sections, quick search (Ctrl/⌘ K) and the account menu.
 */
export default async function AppHeader({ userId, active }: { userId: string; active?: AppNavId }) {
  const [user, portfolios, admin] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
    prisma.portfolio.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, slug: true, status: true },
    }),
    isAdmin(userId),
  ]);
  const live = portfolios.find((p) => p.status === "published");
  const liveUrl = live ? appUrl(`/u/${live.slug}`) : null;

  const items: CommandItem[] = [
    { group: "Go to", label: "Dashboard", href: "/dashboard", keywords: "home profile overview" },
    { group: "Go to", label: "Create a new portfolio", href: "/dashboard/new", keywords: "add start setup" },
    { group: "Go to", label: "Account settings", href: "/settings", keywords: "name password delete email profile" },
    { group: "Go to", label: "Templates", href: "/templates", keywords: "themes design look" },
    { group: "Go to", label: "Community designs", href: "/community", keywords: "marketplace store buy share themes looks" },
    { group: "Go to", label: "My designs", href: "/community/mine", keywords: "shared library got bought sell" },
    { group: "Go to", label: "Share a design", href: "/community/publish", keywords: "upload sell publish community" },
    ...(admin ? [{ group: "Go to", label: "Admin: moderate designs", href: "/admin", keywords: "moderation reports review" }] : []),
    { group: "Go to", label: "Help center", href: "/help", keywords: "support faq questions" },
    ...(liveUrl ? [{ group: "Go to", label: "Open my live site", href: liveUrl, external: true, hint: "New tab", keywords: "view public" }] : []),
    ...portfolios.flatMap((p) => [
      { group: "Portfolios", label: `Edit “${p.title}”`, href: `/portfolio/${p.id}/edit`, hint: p.status === "published" ? "Live" : "Draft", keywords: "editor content design deploy publish" },
      { group: "Portfolios", label: `Analytics for “${p.title}”`, href: `/portfolio/${p.id}/analytics`, keywords: "visitors bounce stats views" },
    ]),
    ...HELP_ARTICLES.map((a) => ({
      group: "Help",
      label: a.title,
      href: `/help#${a.id}`,
      hint: HELP_TOPICS.find((t) => t.id === a.topic)?.title,
      keywords: a.body.join(" ").slice(0, 300),
    })),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Logo href="/dashboard" label="Dashboard" />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.id}
              href={n.href}
              aria-current={active === n.id ? "page" : undefined}
              className={clsx(
                "relative rounded-md px-3 py-1.5 text-sm transition-colors",
                active === n.id
                  ? "font-medium text-neutral-900 after:absolute after:inset-x-3 after:-bottom-[11px] after:h-0.5 after:rounded-full after:bg-brand"
                  : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <CommandMenu items={items} />
          <UserMenu name={user?.name ?? ""} email={user?.email ?? ""} liveUrl={liveUrl} isAdmin={admin} signOut={signOutAction} />
        </div>
      </div>
    </header>
  );
}

/** Breadcrumbs + page title + actions, the same on every app page. */
export function PageHeading({
  crumbs = [],
  title,
  description,
  actions,
}: {
  crumbs?: { label: string; href?: string }[];
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-1.5">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-neutral-500">
              {crumbs.map((c, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  {i > 0 && <span aria-hidden className="text-neutral-300">/</span>}
                  {c.href ? (
                    <Link href={c.href} className="hover:text-neutral-900">{c.label}</Link>
                  ) : (
                    <span aria-current="page" className="max-w-[14rem] truncate text-neutral-700">{c.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="truncate text-2xl font-semibold tracking-tight text-neutral-900">{title}</h1>
        {description && <div className="mt-1 text-sm text-neutral-600">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
