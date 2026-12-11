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
      <div className="sticky top-0 z-50 border-b border-neutral-200 bg-white/95 text-sm backdrop-blur" style={{ fontFamily: "var(--font-geist-sans), system-ui, sans-serif" }}>
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link href="/templates" className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            All templates
          </Link>
          <nav aria-label="Templates" className="hidden items-center gap-1 rounded-lg bg-neutral-100 p-1 md:flex">
            {THEMES.map((t) => (
              <Link
                key={t.id}
                href={`/demo/${t.id}`}
                aria-current={t.id === themeId ? "page" : undefined}
                className={t.id === themeId ? "rounded-md bg-white px-3 py-1 font-medium text-neutral-900 shadow-sm" : "rounded-md px-3 py-1 text-neutral-600 hover:text-neutral-900"}
              >
                {t.name}
              </Link>
            ))}
          </nav>
          <span className="truncate font-medium text-neutral-900 md:hidden">{getTheme(themeId).name}</span>
          <div className="ml-auto flex items-center gap-2">
            <Link href={`/demo/${themeId}?mode=${other}`} className="whitespace-nowrap rounded-md px-2 py-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900">
              {other === "dark" ? "Dark version" : "Light version"}
            </Link>
            <Link href={`/dashboard/new?template=${themeId}`} className="whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-1.5 font-medium text-white hover:bg-neutral-800">
              Use this template
            </Link>
          </div>
        </div>
        <p className="border-t border-neutral-200 bg-neutral-50 px-4 py-1.5 text-center text-xs text-neutral-500">
          Sample content. Your portfolio will show your own details.
        </p>
      </div>
      <PortfolioView profile={SAMPLE_PROFILE} design={design} />
    </>
  );
}
