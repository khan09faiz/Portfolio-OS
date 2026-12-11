import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import { parseDesign } from "@/lib/community/designs";
import PortfolioView from "@/components/portfolio/portfolio-view";

export const metadata: Metadata = { robots: { index: false } };

export default async function DesignPreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const design = await prisma.communityDesign.findUnique({ where: { slug } });
  const userId = await currentUserId().catch(() => null);
  if (!design || (design.status !== "published" && design.authorId !== userId)) notFound();

  return (
    <>
      <div className="sticky top-0 z-50 border-b border-neutral-200 bg-white/95 text-sm backdrop-blur" style={{ fontFamily: "var(--font-geist-sans), system-ui, sans-serif" }}>
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link href={`/community/${design.slug}`} className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Back to design
          </Link>
          <span className="truncate font-medium text-neutral-900">{design.name}</span>
          <Link href={`/community/${design.slug}#get`} className="ml-auto whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-1.5 font-medium text-white hover:bg-neutral-800">
            Use this design
          </Link>
        </div>
        <p className="border-t border-neutral-200 bg-neutral-50 px-4 py-1.5 text-center text-xs text-neutral-500">Sample content. Your portfolio will show your own details.</p>
      </div>
      <PortfolioView profile={SAMPLE_PROFILE} design={parseDesign(design.design)} />
    </>
  );
}
