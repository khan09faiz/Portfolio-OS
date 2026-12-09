import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPortfolioAnalytics } from "@/lib/analytics";
import AnalyticsChart from "@/components/analytics/analytics-chart";
import BarList from "@/components/analytics/bar-list";
import ThemeToggle from "@/components/ui/theme-toggle";

const DEVICE_LABELS: Record<string, string> = { desktop: "Desktop", mobile: "Mobile", tablet: "Tablet" };
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(code: string): string {
  if (code === "Other") return code;
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums text-neutral-900">{value}</p>
    </div>
  );
}

const fmt = (n: number) => n.toLocaleString("en-US");

export default async function PortfolioAnalyticsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  const portfolio = await prisma.portfolio.findUnique({ where: { id } });
  if (!portfolio || portfolio.userId !== (session.user as { id: string }).id) notFound();

  const a = await getPortfolioAnalytics(id);

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-6">
          <Link href="/dashboard" className="whitespace-nowrap text-sm text-neutral-500 hover:text-neutral-900">
            ← Dashboard
          </Link>
          <h1 className="truncate text-lg font-semibold">{portfolio.title} — Analytics</h1>
          <ThemeToggle className="ml-auto" />
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile label="Views, last 14 days" value={fmt(a.views)} />
          <StatTile label="Visitors, last 14 days" value={fmt(a.visitors)} />
          <StatTile label="Total views" value={fmt(a.total)} />
          <StatTile label="Status" value={portfolio.status === "published" ? "Published" : "Draft"} />
        </div>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-neutral-600">Views per day, last 14 days</h2>
          <AnalyticsChart daily={a.daily} />
        </section>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <BarList title="Top referrers" rows={a.referrers} empty="No visits with referrer data yet." />
          <BarList
            title="Devices"
            rows={a.devices}
            label={(k) => DEVICE_LABELS[k] ?? k}
            empty="No visits with device data yet."
          />
          {a.countries.length > 0 && (
            <BarList title="Countries" rows={a.countries} label={countryName} empty="" />
          )}
        </div>

        <p className="text-xs leading-relaxed text-neutral-500">
          Your own visits while signed in, bots, link previews and prefetches aren&apos;t counted.
          Visitors are counted once per day per browser, using a daily-rotating hash — IP addresses
          are never stored.
          {a.untracked > 0 &&
            ` ${fmt(a.untracked)} ${a.untracked === 1 ? "view was" : "views were"} recorded before visitor details were collected and count${a.untracked === 1 ? "s" : ""} as views only.`}
        </p>
      </main>
    </div>
  );
}
