import { headers } from "next/headers";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
import { classifyView } from "@/lib/view-tracking";
import { summarizeViews, windowStart } from "@/lib/analytics-summary";

/**
 * Records a visit to a public portfolio page, unless it's the owner looking
 * at their own site, a bot or link-preview fetcher, or a prefetch. Request
 * data is read during render (Server Components can't read headers inside
 * `after`); the write happens after the response is sent and never breaks
 * the page.
 */
export async function trackPortfolioView(portfolio: { id: string; userId: string; customDomain: string | null }) {
  const h = await headers();
  const viewerId = await currentUserId().catch(() => null);

  const view = classifyView(
    {
      userAgent: h.get("user-agent"),
      referer: h.get("referer"),
      ip: h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip"),
      country: h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry"),
      purpose: h.get("sec-purpose") ?? h.get("purpose"),
    },
    {
      portfolioId: portfolio.id,
      viewerIsOwner: viewerId === portfolio.userId,
      ownHosts: [process.env.APP_HOST || "localhost", ...(portfolio.customDomain ? [portfolio.customDomain] : [])],
      secret: process.env.AUTH_SECRET || "portfolio-os",
    }
  );
  if (!view) return;

  after(() =>
    prisma.portfolioPageView.create({ data: { portfolioId: portfolio.id, ...view } }).then(
      () => {},
      () => {}
    )
  );
}

export async function getPortfolioAnalytics(portfolioId: string, now = new Date()) {
  const [total, rows] = await Promise.all([
    prisma.portfolioPageView.count({ where: { portfolioId } }),
    prisma.portfolioPageView.findMany({
      where: { portfolioId, createdAt: { gte: windowStart(now) } },
      select: { createdAt: true, visitorHash: true, referrerHost: true, device: true, country: true },
    }),
  ]);
  return { total, ...summarizeViews(rows, now) };
}
