import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import PortfolioView from "@/components/portfolio/portfolio-view";
import type { DesignSettings, ProfileContent } from "@/lib/types";
import { recordPortfolioView } from "@/lib/analytics";
import { PortfolioJsonLd, metadataForPortfolio } from "@/lib/public-portfolio";

async function getPortfolioByDomain(host: string) {
  const portfolio = await prisma.portfolio.findUnique({ where: { customDomain: host } });
  if (!portfolio || portfolio.status !== "published") return null;
  return portfolio;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ host: string }>;
}): Promise<Metadata> {
  const { host } = await params;
  const portfolio = await getPortfolioByDomain(host);
  if (!portfolio) return {};
  return metadataForPortfolio(portfolio);
}

export default async function CustomDomainPortfolioPage({
  params,
}: {
  params: Promise<{ host: string }>;
}) {
  const { host } = await params;
  const portfolio = await getPortfolioByDomain(host);
  if (!portfolio) notFound();

  const profile = JSON.parse(portfolio.content) as ProfileContent;
  const design = JSON.parse(portfolio.designSettings) as DesignSettings;

  recordPortfolioView(portfolio.id);

  return (
    <>
      <PortfolioJsonLd portfolio={portfolio} />
      <PortfolioView profile={profile} design={design} />
    </>
  );
}
