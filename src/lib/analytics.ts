import { prisma } from "@/lib/prisma";

/** Fire-and-forget view record; never blocks or breaks the page if it fails. */
export function recordPortfolioView(portfolioId: string) {
  prisma.portfolioPageView.create({ data: { portfolioId } }).catch(() => {});
}

export type DailyViewCount = { date: string; count: number };

/** Local-calendar-day key (not UTC), so a day boundary matches what the viewer sees. */
function dayKey(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function getPortfolioAnalytics(portfolioId: string) {
  const since = new Date();
  since.setDate(since.getDate() - 13);
  since.setHours(0, 0, 0, 0);

  const [total, recent] = await Promise.all([
    prisma.portfolioPageView.count({ where: { portfolioId } }),
    prisma.portfolioPageView.findMany({
      where: { portfolioId, createdAt: { gte: since } },
      select: { createdAt: true },
    }),
  ]);

  const byDay = new Map<string, number>();
  for (let i = 0; i < 14; i++) {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    byDay.set(dayKey(d), 0);
  }
  for (const view of recent) {
    const key = dayKey(view.createdAt);
    byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }

  const daily: DailyViewCount[] = Array.from(byDay.entries()).map(([date, count]) => ({
    date,
    count,
  }));

  return { total, daily };
}
