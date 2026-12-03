import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPortfolioAnalytics } from "@/lib/analytics";
import AnalyticsChart from "@/components/analytics/analytics-chart";
import ThemeToggle from "@/components/ui/theme-toggle";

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

  const { total, daily } = await getPortfolioAnalytics(id);

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-4 px-6">
          <Link href="/dashboard" className="text-sm text-neutral-500 hover:text-neutral-900">
            ← Dashboard
          </Link>
          <h1 className="text-lg font-semibold">{portfolio.title} — Analytics</h1>
          <ThemeToggle className="ml-auto" />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-8 flex gap-8">
          <div>
            <p className="text-sm text-neutral-500">Total views</p>
            <p className="text-3xl font-semibold text-neutral-900">{total}</p>
          </div>
          <div>
            <p className="text-sm text-neutral-500">Status</p>
            <p className="text-3xl font-semibold text-neutral-900 capitalize">{portfolio.status}</p>
          </div>
        </div>

        <h2 className="mb-3 text-sm font-semibold text-neutral-600">Views, last 14 days</h2>
        <AnalyticsChart daily={daily} />
      </main>
    </div>
  );
}
