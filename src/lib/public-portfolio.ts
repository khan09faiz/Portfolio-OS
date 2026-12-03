import type { Metadata } from "next";
import type { Portfolio } from "@prisma/client";
import type { ProfileContent } from "@/lib/types";

export function metadataForPortfolio(portfolio: Portfolio): Metadata {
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
