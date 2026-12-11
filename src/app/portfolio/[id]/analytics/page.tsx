import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import clsx from "clsx";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { appUrl } from "@/lib/app-url";
import { getPortfolioAnalytics } from "@/lib/analytics";
import AnalyticsChart from "@/components/analytics/analytics-chart";
import { CLICK_LABELS, COUNTRY_NAME, RankedBars, SECTION_LABELS, StatTile, formatDuration } from "@/components/analytics/stats";
import AppHeader from "@/components/site/app-header";
import { buttonClass } from "@/components/ui/button";

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

export default async function PortfolioAnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  const portfolio = await prisma.portfolio.findUnique({ where: { id } });
  if (!portfolio || portfolio.userId !== (session.user as { id: string }).id) notFound();

  const { range } = await searchParams;
  const days = RANGES.find((r) => String(r.days) === range)?.days ?? 30;
  const a = await getPortfolioAnalytics(id, days);
  const live = portfolio.status === "published";
  const period = `previous ${days} days`;

  return (
    <div className="min-h-screen bg-neutral-50">
      <AppHeader userId={portfolio.userId} />

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="mb-1.5">
              <ol className="flex items-center gap-1.5 text-sm text-neutral-500">
                <li><Link href="/dashboard" className="hover:text-neutral-900">Dashboard</Link></li>
                <li aria-hidden className="text-neutral-300">/</li>
                <li><Link href={`/portfolio/${portfolio.id}/edit`} className="max-w-[14rem] truncate hover:text-neutral-900">{portfolio.title}</Link></li>
                <li aria-hidden className="text-neutral-300">/</li>
                <li aria-current="page" className="text-neutral-700">Analytics</li>
              </ol>
            </nav>
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Analytics</h1>
            <p className="text-sm text-neutral-600">
              {live ? (
                <a className="underline-offset-2 hover:underline" href={appUrl(`/u/${portfolio.slug}`)} target="_blank" rel="noreferrer">
                  {appUrl(`/u/${portfolio.slug}`).replace(/^https?:\/\//, "")} ↗
                </a>
              ) : (
                "Not online right now, so it isn't getting new visitors."
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {live && (
              <span className="flex items-center gap-1.5 text-sm text-neutral-700" title="Visits in the last 5 minutes">
                <span aria-hidden className={clsx("h-2 w-2 rounded-full", a.liveNow ? "animate-pulse bg-green-600" : "bg-neutral-300")} />
                {a.liveNow} online now
              </span>
            )}
            <nav className="inline-flex gap-1 rounded-lg border border-neutral-200 bg-white p-1" aria-label="Time range">
              {RANGES.map((r) => (
                <Link
                  key={r.days}
                  href={`?range=${r.days}`}
                  aria-current={r.days === days ? "page" : undefined}
                  className={clsx("rounded-md px-3 py-1 text-xs font-medium", r.days === days ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100")}
                >
                  {r.label}
                </Link>
              ))}
            </nav>
            {!live && <Link href={`/portfolio/${id}/edit`} className={buttonClass({ size: "sm" })}>Deploy it</Link>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile label="Visitors" value={a.visitors} delta={{ now: a.visitors, before: a.prevVisitors, period }} info="Unique people per day, counted without cookies." />
          <StatTile label="Page views" value={a.views} delta={{ now: a.views, before: a.prevViews, period }} hint={`${a.total} all time`} />
          <StatTile
            label="Bounce rate"
            value={a.bounceRate === null ? "—" : `${a.bounceRate}%`}
            delta={{ now: a.bounceRate, before: a.prevBounceRate, period, points: true, lowerIsBetter: true }}
            info="Visits that left within 10 seconds without clicking anything. Lower is better."
          />
          <StatTile
            label="Time on page"
            value={formatDuration(a.medianSeconds)}
            hint={a.avgScroll === null ? "Median visit" : `Median visit · scrolled ${a.avgScroll}% on average`}
            info="Median time visitors spent with your page open in front of them."
          />
        </div>

        <section aria-labelledby="trend">
          <h2 id="trend" className="mb-3 text-sm font-semibold text-neutral-700">Per day, last {days} days</h2>
          <AnalyticsChart daily={a.daily} />
        </section>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <RankedBars title="Sources" items={a.referrers} empty="No visits yet." />
          <RankedBars title="Link clicks" items={a.clicks} empty="No clicks yet." labelFor={(l) => CLICK_LABELS[l] ?? l} note={a.clickTotal ? `${a.clickTotal} total` : undefined} />
          <RankedBars
            title="Sections people reached"
            items={a.sections}
            unit="%"
            max={100}
            empty="Shows once visitors start scrolling your page."
            labelFor={(l) => SECTION_LABELS[l] ?? l}
            note="Share of visits that scrolled to each section."
          />
          <RankedBars title="Countries" items={a.countries} empty="Shown when your host provides location (e.g. Cloudflare)." labelFor={COUNTRY_NAME} />
          <RankedBars title="Devices" items={a.devices} empty="No visits yet." />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <RankedBars title="Browsers" items={a.browsers} empty="No visits yet." />
          <RankedBars title="Operating systems" items={a.oses} empty="No visits yet." />
        </div>

        <p className="text-xs text-neutral-500">
          Measured on our own servers — no tracking cookies or third-party scripts. Bots and your own visits aren&apos;t counted,
          reloads within 30 minutes count once, and visitors&apos; IP addresses are never stored.
        </p>
      </main>
    </div>
  );
}
