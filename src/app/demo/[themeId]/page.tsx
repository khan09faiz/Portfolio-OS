import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import PortfolioView from "@/components/portfolio/portfolio-view";
import { THEMES, getTheme } from "@/lib/themes";
import { defaultDesignSettings } from "@/lib/types";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";

export function generateStaticParams() {
  return THEMES.map((t) => ({ themeId: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ themeId: string }> }): Promise<Metadata> {
  const { themeId } = await params;
  return { title: `${getTheme(themeId).name} theme demo — Portfolio OS`, robots: { index: false } };
}

export default async function ThemeDemoPage({
  params,
  searchParams,
}: {
  params: Promise<{ themeId: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { themeId } = await params;
  const { mode } = await searchParams;
  if (!THEMES.some((t) => t.id === themeId)) notFound();

  const base = defaultDesignSettings(themeId);
  const design = { ...base, mode: mode === "dark" ? "dark" : mode === "light" ? "light" : base.mode } as const;
  const other = design.mode === "dark" ? "light" : "dark";

  return (
    <>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-neutral-200 bg-white/90 px-4 py-2 text-sm backdrop-blur">
        <span className="text-neutral-600">
          Demo of the <strong className="text-neutral-900">{getTheme(themeId).name}</strong> theme with sample content
        </span>
        <div className="flex items-center gap-3">
          <Link href={`/demo/${themeId}?mode=${other}`} className="text-neutral-600 hover:text-neutral-900">
            View {other}
          </Link>
          <Link href="/signup" className="rounded-lg bg-neutral-900 px-3 py-1.5 font-medium text-white">
            Use this theme
          </Link>
        </div>
      </div>
      <PortfolioView profile={SAMPLE_PROFILE} design={design} />
    </>
  );
}
