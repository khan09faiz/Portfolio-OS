import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getTheme } from "@/lib/themes";
import DashboardActions from "@/components/dashboard/dashboard-actions";
import AppHeader, { PageHeading } from "@/components/site/app-header";
import CopyButton from "@/components/ui/copy-button";
import { checkReadiness, isReady } from "@/lib/deploy/readiness";
import { normalizeProfile } from "@/lib/types";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";
import { getPortfolioAnalytics } from "@/lib/analytics";
import { sourceHash } from "@/lib/deploy/run";
import { appUrl } from "@/lib/app-url";
import { Sparkline } from "@/components/analytics/stats";
import { MAX_PORTFOLIOS_PER_USER } from "@/lib/slug";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userId = (session.user as { id: string }).id;
  const portfolios = await prisma.portfolio.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { views: true } } },
  });
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, emailVerifiedAt: true, githubLogin: true, passwordHash: true, createdAt: true },
  });
  if (!user) redirect("/login");
  const liveSite = portfolios.find((p) => p.status === "published");
  const liveStats = liveSite ? await getPortfolioAnalytics(liveSite.id, 7) : null;
  const liveProfile = liveSite ? JSON.parse(liveSite.liveContent ?? liveSite.content) : null;
  const displayName = user.name || liveProfile?.fullName || user.email.split("@")[0];
  const initials = displayName.split(/\s+/).map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();
  // Getting started: shown until the essentials are done, then it gets out of the way.
  const main = liveSite ?? portfolios[0];
  const mainReady = main ? isReady(checkReadiness(normalizeProfile(JSON.parse(main.content)))) : false;
  const setup = [
    { label: "Create your portfolio", done: portfolios.length > 0, href: "/dashboard/new", action: "Start" },
    { label: "Fill in the required details", done: mainReady, href: main ? `/portfolio/${main.id}/edit` : "/dashboard/new", action: "Open editor" },
    { label: "Verify your email", done: Boolean(user.emailVerifiedAt), href: main ? `/portfolio/${main.id}/edit` : "/dashboard/new", action: "Verify when you deploy" },
    { label: "Deploy your site", done: Boolean(liveSite), href: main ? `/portfolio/${main.id}/edit` : "/dashboard/new", action: "Deploy" },
  ];
  const setupDone = setup.filter((s) => s.done).length;
  const firstName = displayName.split(/\s+/)[0];
  const liveUrl = liveSite ? appUrl(`/u/${liveSite.slug}`) : null;
  const hasUndeployed = (p: (typeof portfolios)[number]) =>
    p.status === "published" && p.liveSourceHash !== null && p.liveSourceHash !== sourceHash(p.content, p.designSettings);

  return (
    <div className="min-h-screen bg-neutral-50">
      <AppHeader userId={userId} active="dashboard" />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <PageHeading
          title={`Welcome back, ${firstName}`}
          description={liveSite ? "Your site is live. Here's how it's doing." : "Let's get your portfolio online."}
          actions={<Link href="/dashboard/new" className={buttonClass({ size: "sm" })}>New portfolio</Link>}
        />

        {setupDone < setup.length && (
          <Card className="mt-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-neutral-900">Get your site online</h2>
                <p className="text-sm text-neutral-600">{setupDone} of {setup.length} done. It&apos;s free, and the next step is always below.</p>
              </div>
              <div className="h-2 w-40 overflow-hidden rounded-full bg-neutral-100" role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={setup.length} aria-valuenow={setupDone}>
                <div className="h-full rounded-full bg-brand" style={{ width: `${(setupDone / setup.length) * 100}%` }} />
              </div>
            </div>
            <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {setup.map((step, i) => {
                const isNext = !step.done && setup.slice(0, i).every((x) => x.done);
                return (
                  <li key={step.label} className={"rounded-xl border p-4 " + (isNext ? "border-brand bg-brand-soft" : "border-neutral-200")}>
                    <div className="flex items-center gap-2.5">
                      <span aria-hidden className={"flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold " + (step.done ? "bg-green-600 text-white" : isNext ? "bg-brand text-white" : "bg-neutral-100 text-neutral-500")}>
                        {step.done ? "✓" : i + 1}
                      </span>
                      <span className={"text-sm font-medium " + (step.done ? "text-neutral-500 line-through decoration-neutral-300" : "text-neutral-900")}>{step.label}</span>
                      <span className="sr-only">{step.done ? "(done)" : "(to do)"}</span>
                    </div>
                    {isNext && (
                      <Link href={step.href} className={buttonClass({ size: "sm", className: "mt-3" })}>{step.action}</Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </Card>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Profile */}
          <Card className="p-6">
            <div className="flex items-center gap-4">
              {liveProfile?.photoUrl && /^https?:\/\//.test(liveProfile.photoUrl) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={liveProfile.photoUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
              ) : (
                <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-900 text-lg font-semibold text-white">{initials}</span>
              )}
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold text-neutral-900">{displayName}</h1>
                {liveProfile?.headline && <p className="truncate text-sm text-neutral-600">{liveProfile.headline}</p>}
              </div>
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-500">Email</dt>
                <dd className="min-w-0 truncate text-right text-neutral-800">
                  {user.email} {user.emailVerifiedAt ? <span className="text-green-700 dark:text-green-400">✓ verified</span> : <span className="text-neutral-500">(not verified)</span>}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-500">Sign-in</dt>
                <dd className="text-right text-neutral-800">{[user.passwordHash && "Password", user.githubLogin && "GitHub"].filter(Boolean).join(" · ") || "Google"}</dd>
              </div>
              {user.githubLogin && (
                <div className="flex justify-between gap-3">
                  <dt className="text-neutral-500">GitHub</dt>
                  <dd className="text-right"><a className="text-neutral-800 underline-offset-2 hover:underline" href={`https://github.com/${user.githubLogin}`} target="_blank" rel="noreferrer">@{user.githubLogin}</a></dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-500">Member since</dt>
                <dd className="text-right text-neutral-800">{user.createdAt.toLocaleDateString(undefined, { month: "short", year: "numeric" })}</dd>
              </div>
            </dl>
            <Link href="/settings" className={buttonClass({ variant: "outline", size: "sm", className: "mt-5 w-full" })}>Account settings</Link>
          </Card>

          {/* Live site */}
          <Card className="overflow-hidden lg:col-span-2">
            {liveSite && liveStats ? (
              <div className="grid h-full sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                <div className="relative aspect-[16/10] overflow-hidden border-b border-neutral-200 sm:aspect-auto sm:min-h-48 sm:border-b-0 sm:border-r">
                  <ThemeThumbnail profile={liveProfile} design={JSON.parse(liveSite.liveDesign ?? liveSite.designSettings)} className="!absolute inset-0" />
                  <a
                    href={appUrl(`/u/${liveSite.slug}`)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open your live site"
                    className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-neutral-900"
                  />
                </div>
                <div className="flex flex-col p-5">
                  <div className="flex items-center gap-2">
                    <span aria-hidden className="h-2 w-2 rounded-full bg-green-600" />
                    <h2 className="text-sm font-semibold text-neutral-700">Your site is live</h2>
                  </div>
                  <a href={appUrl(`/u/${liveSite.slug}`)} target="_blank" rel="noreferrer" className="mt-1 truncate font-medium text-neutral-900 underline-offset-2 hover:underline">
                    {appUrl(`/u/${liveSite.slug}`).replace(/^https?:\/\//, "")}
                  </a>
                  {liveSite.deployedAt && <p className="text-xs text-neutral-500">Last deployed {liveSite.deployedAt.toLocaleDateString(undefined, { day: "numeric", month: "short" })}</p>}
                  {hasUndeployed(liveSite) && (
                    <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">You have edits that aren&apos;t live yet — open the editor and click “Update site”.</p>
                  )}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div><p className="text-xl font-semibold tabular-nums text-neutral-900">{liveStats.visitors}</p><p className="text-[11px] text-neutral-500">visitors, 7d</p></div>
                    <div><p className="text-xl font-semibold tabular-nums text-neutral-900">{liveStats.bounceRate === null ? "—" : `${liveStats.bounceRate}%`}</p><p className="text-[11px] text-neutral-500">bounce rate</p></div>
                    <div><p className="text-xl font-semibold tabular-nums text-neutral-900">{liveStats.clickTotal}</p><p className="text-[11px] text-neutral-500">link clicks</p></div>
                  </div>
                  <div className="mt-3 flex items-center justify-center">
                    <Sparkline values={liveStats.daily.map((d) => d.visitors)} label="Visitors per day, last 7 days" />
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2 pt-4">
                    <a href={appUrl(`/u/${liveSite.slug}`)} target="_blank" rel="noreferrer" className={buttonClass({ size: "sm" })}>Open my site</a>
                    <CopyButton text={liveUrl!} />
                    <Link href={`/portfolio/${liveSite.id}/analytics`} className={buttonClass({ variant: "outline", size: "sm" })}>Analytics</Link>
                    <Link href={`/portfolio/${liveSite.id}/edit`} className={buttonClass({ variant: "outline", size: "sm" })}>Edit</Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col items-start justify-center gap-3 p-8">
                <h2 className="text-lg font-medium text-neutral-900">You don&apos;t have a live site yet</h2>
                <p className="max-w-md text-sm text-neutral-600">
                  {portfolios.length
                    ? "Open a portfolio and click Deploy — it's free, and we handle everything."
                    : "Start from your resume, LinkedIn or GitHub — it takes a couple of minutes."}
                </p>
                <Link href={portfolios.length ? `/portfolio/${portfolios[0].id}/edit` : "/dashboard/new"} className={buttonClass({ size: "sm" })}>
                  {portfolios.length ? "Open my portfolio" : "Create my portfolio"}
                </Link>
              </div>
            )}
          </Card>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Your portfolios</h2>
            <p className="text-sm text-neutral-500">{portfolios.length} of {MAX_PORTFOLIOS_PER_USER} used. One can be live at a time.</p>
          </div>
          <Link href="/templates" className={buttonClass({ variant: "outline", size: "sm", className: "whitespace-nowrap" })}>Browse templates</Link>
        </div>

        {portfolios.length === 0 ? (
          <Card className="mt-10 flex flex-col items-center justify-center gap-3 p-16 text-center">
            <h2 className="text-lg font-medium text-neutral-900">No portfolios yet</h2>
            <p className="max-w-sm text-sm text-neutral-600">
              Upload your resume or enter your details manually to create your first portfolio.
            </p>
            <Link href="/dashboard/new" className={buttonClass({ className: "mt-2" })}>Create my portfolio</Link>
          </Card>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {portfolios.map((p) => {
              const theme = getTheme(p.themeId);
              return (
                <Card key={p.id} className="flex flex-col overflow-hidden">
                  <div className="relative">
                    <ThemeThumbnail
                      profile={JSON.parse(p.content)}
                      design={JSON.parse(p.designSettings)}
                      className="aspect-[16/9] border-b border-neutral-200"
                    />
                    <Link
                      href={`/portfolio/${p.id}/edit`}
                      aria-label={`Edit ${p.title}`}
                      className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-neutral-900"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-medium text-neutral-900">{p.title}</h3>
                      <span
                        className={
                          "rounded-full px-2 py-0.5 text-xs font-medium " +
                          (p.status === "published"
                            ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400"
                            : "bg-neutral-100 text-neutral-600")
                        }
                      >
                        {p.status === "published" ? "live" : "draft"}
                      </span>
                      {hasUndeployed(p) && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">edits not live</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">
                      {theme.name} theme, {p._count.views} view{p._count.views === 1 ? "" : "s"}, edited {p.updatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link href={`/portfolio/${p.id}/edit`} className={buttonClass({ variant: "outline", size: "sm" })}>Edit</Link>
                      {p.status === "published" && (
                        <Link href={`/u/${p.slug}`} target="_blank" className={buttonClass({ variant: "outline", size: "sm" })}>View</Link>
                      )}
                      <Link href={`/portfolio/${p.id}/analytics`} className={buttonClass({ variant: "outline", size: "sm" })}>Analytics</Link>
                    </div>
                    <div className="mt-auto pt-4">
                      <DashboardActions portfolioId={p.id} />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
