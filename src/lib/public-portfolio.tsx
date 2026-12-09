import type { Metadata } from "next";
import type { Portfolio } from "@prisma/client";
import PortfolioView from "@/components/portfolio/portfolio-view";
import { appUrl } from "@/lib/app-url";
import { safeHref } from "@/lib/safe-url";
import { liveSnapshot } from "@/lib/snapshot";

// Everything on this page reads the published snapshot, never the draft.

/** The portfolio's canonical address: its verified custom domain if it has one. */
export function publicUrl(portfolio: Pick<Portfolio, "slug" | "customDomain">): string {
  return portfolio.customDomain ? `https://${portfolio.customDomain}` : appUrl(`/u/${portfolio.slug}`);
}

export function metadataForPortfolio(portfolio: Portfolio): Metadata {
  const { profile } = liveSnapshot(portfolio);
  const name = profile.fullName || portfolio.title;
  const title = profile.headline ? `${name} — ${profile.headline}` : name;
  const description = profile.summary?.slice(0, 160) || `${name}'s portfolio.`;
  const url = publicUrl(portfolio);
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
function PortfolioJsonLd({ portfolio }: { portfolio: Portfolio }) {
  const { profile } = liveSnapshot(portfolio);
  const sameAs = Object.values(profile.social ?? {})
    .map((v) => safeHref(v))
    .filter(Boolean);
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.fullName,
    jobTitle: profile.headline || undefined,
    description: profile.summary || undefined,
    url: publicUrl(portfolio),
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

/** The public page for a published portfolio, as served at /u/[slug] and on custom domains. */
export function PublicPortfolio({ portfolio }: { portfolio: Portfolio }) {
  const { profile, design } = liveSnapshot(portfolio);
  return (
    <>
      <PortfolioJsonLd portfolio={portfolio} />
      <PortfolioView profile={profile} design={design} />
    </>
  );
}
