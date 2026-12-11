import type { Metadata } from "next";
import { after } from "next/server";
import { headers } from "next/headers";
import type { Portfolio } from "@prisma/client";
import { normalizeDesign, normalizeProfile, type DesignSettings, type ProfileContent } from "@/lib/types";
import { appUrl } from "@/lib/app-url";
import { safeHref } from "@/lib/safe-url";
import { currentUserId } from "@/lib/auth";
import { prepareVisit, saveVisit, visitInfo } from "@/lib/analytics";
import PortfolioView from "@/components/portfolio/portfolio-view";
import SiteTracker from "@/components/portfolio/site-tracker";
import OwnerBar from "@/components/portfolio/owner-bar";
import { prisma } from "@/lib/prisma";
import { sourceHash } from "@/lib/deploy/run";

/**
 * Visitors only ever see the deployed snapshot (cleaned, privacy-filtered).
 * Sites published before deploys existed have no snapshot; they fall back to
 * the saved content until their next deploy.
 */
function profileOf(portfolio: Portfolio): ProfileContent {
  return normalizeProfile(JSON.parse(portfolio.liveContent ?? portfolio.content));
}

function designOf(portfolio: Portfolio): DesignSettings {
  return normalizeDesign(JSON.parse(portfolio.liveDesign ?? portfolio.designSettings));
}

/** The whole public page: structured data, the portfolio, and analytics. */
export async function LivePortfolio({ portfolio }: { portfolio: Portfolio }) {
  // Read request data now; it can't be read inside after() in a page.
  const info = visitInfo(await headers());
  const viewerId = await currentUserId().catch(() => null);
  // The owner's own visits and bots aren't counted.
  const visit = viewerId === portfolio.userId ? null : await prepareVisit(portfolio.id, info);
  if (visit?.isNew) after(() => saveVisit(visit.viewId, portfolio.id, info));

  const isOwner = Boolean(viewerId) && viewerId === portfolio.userId;

  return (
    <>
      <PortfolioJsonLd portfolio={portfolio} />
      <PortfolioView profile={profileOf(portfolio)} design={designOf(portfolio)} />
      <SiteTracker portfolioId={portfolio.id} viewId={visit?.viewId ?? null} />
      {/* Only the owner gets a way back into the app; visitors get nothing of ours. */}
      {isOwner && <OwnerBar {...await ownerBarProps(portfolio)} />}
    </>
  );
}

/** Links and a quick stat for the owner's bar. Not a component: plain data. */
async function ownerBarProps(portfolio: Portfolio) {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const visitors = await prisma.portfolioPageView.groupBy({
    by: ["visitorHash"],
    where: { portfolioId: portfolio.id, createdAt: { gte: since } },
  });
  const hasChanges = portfolio.liveSourceHash !== null && portfolio.liveSourceHash !== sourceHash(portfolio.content, portfolio.designSettings);
  return {
    editHref: appUrl(`/portfolio/${portfolio.id}/edit`),
    analyticsHref: appUrl(`/portfolio/${portfolio.id}/analytics`),
    dashboardHref: appUrl("/dashboard"),
    hasChanges,
    visitors7d: visitors.length,
  };
}

export function metadataForPortfolio(portfolio: Portfolio): Metadata {
  const profile = profileOf(portfolio);
  const name = profile.fullName || portfolio.title;
  const title = profile.headline ? `${name} — ${profile.headline}` : name;
  const description = profile.summary?.slice(0, 160) || `${name}'s portfolio.`;
  const url = appUrl(`/u/${portfolio.slug}`);
  const image = safeHref(profile.photoUrl);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "profile", images: image ? [image] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}

/** schema.org Person data so search engines understand who the page is about. */
export function PortfolioJsonLd({ portfolio }: { portfolio: Portfolio }) {
  const profile = profileOf(portfolio);
  const sameAs = Object.values(profile.social ?? {})
    .map((v) => safeHref(v))
    .filter(Boolean);
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.fullName,
    jobTitle: profile.headline || undefined,
    description: profile.summary || undefined,
    url: appUrl(`/u/${portfolio.slug}`),
    image: safeHref(profile.photoUrl),
    address: profile.location || undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    alumniOf: profile.education.map((e) => ({ "@type": "EducationalOrganization", name: e.institution })),
    worksFor: profile.experience
      .filter((e) => e.current)
      .map((e) => ({ "@type": "Organization", name: e.company })),
  };
  return (
    <script
      type="application/ld+json"
      // Escape "<" so user content can't close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
