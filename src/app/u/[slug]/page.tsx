import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import PortfolioView from "@/components/portfolio/portfolio-view";
import type { DesignSettings, ProfileContent } from "@/lib/types";

async function getPublishedPortfolio(slug: string) {
  const portfolio = await prisma.portfolio.findUnique({ where: { slug } });
  if (!portfolio || portfolio.status !== "published") return null;
  return portfolio;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const portfolio = await getPublishedPortfolio(slug);
  if (!portfolio) return {};

  const profile = JSON.parse(portfolio.content) as ProfileContent;
  const title = `${profile.fullName} — ${profile.headline ?? "Portfolio"}`;
  const description = profile.summary?.slice(0, 160) || `${profile.fullName}'s portfolio.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "profile" },
    twitter: { card: "summary", title, description },
  };
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const portfolio = await getPublishedPortfolio(slug);
  if (!portfolio) notFound();

  const profile = JSON.parse(portfolio.content) as ProfileContent;
  const design = JSON.parse(portfolio.designSettings) as DesignSettings;

  return <PortfolioView profile={profile} design={design} />;
}
