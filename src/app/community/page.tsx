import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { currentUserId } from "@/lib/auth";
import { THEMES } from "@/lib/themes";
import { SORTS, listDesigns } from "@/lib/community/designs";
import { buttonClass } from "@/components/ui/button";
import AppHeader from "@/components/site/app-header";
import MarketingHeader from "@/components/site/marketing-header";
import MarketingFooter from "@/components/site/marketing-footer";
import DesignCard from "@/components/community/design-card";

export const metadata: Metadata = {
  title: "Community designs | Portfolio OS",
  description: "Portfolio designs made and shared by Portfolio OS members. Preview them with sample content and use one on your own portfolio.",
};

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ q?: string; theme?: string; sort?: string }> }) {
  const { q = "", theme = "", sort = "popular" } = await searchParams;
  const userId = await currentUserId().catch(() => null);
  const designs = await listDesigns({ q, theme, sort });
  const activeSort = SORTS.find((s) => s.id === sort)?.id ?? "popular";
  const link = (patch: Record<string, string>) => {
    const params = new URLSearchParams({ ...(q && { q }), ...(theme && { theme }), ...(activeSort !== "popular" && { sort: activeSort }), ...patch });
    for (const [k, v] of [...params]) if (!v) params.delete(k);
    const s = params.toString();
    return `/community${s ? `?${s}` : ""}`;
  };

  return (
    <div className="flex min-h-screen flex-col">
      {userId ? <AppHeader userId={userId} active="community" /> : <MarketingHeader active="community" />}
      <main className="flex-1">
        <section className="border-b border-neutral-200 bg-neutral-50">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="font-display text-4xl font-medium tracking-tight text-neutral-900 sm:text-5xl">Community designs</h1>
              <p className="mt-3 max-w-xl text-neutral-600">
                Looks made by other members. Preview any of them with sample content, then use it on your portfolio in one click. Your words stay exactly as they are.
              </p>
            </div>
            <div className="flex gap-2">
              {userId && <Link href="/community/mine" className={buttonClass({ variant: "outline" })}>My designs</Link>}
              <Link href="/community/publish" className={buttonClass()}>Share your design</Link>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          {/* Filters in one row: search, base template, sort. Plain links and a GET form, so they work without JavaScript. */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <form action="/community" className="flex flex-1 items-center gap-2" role="search">
              {theme && <input type="hidden" name="theme" value={theme} />}
              {activeSort !== "popular" && <input type="hidden" name="sort" value={activeSort} />}
              <label htmlFor="community-q" className="sr-only">Search designs</label>
              <input
                id="community-q"
                name="q"
                defaultValue={q}
                placeholder="Search designs or tags"
                className="h-10 w-full max-w-md rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-brand focus:ring-2 focus:ring-brand/25"
              />
              <button className={buttonClass({ variant: "outline" })}>Search</button>
            </form>
            <nav aria-label="Base template" className="flex flex-wrap gap-1.5">
              {[{ id: "", name: "All" }, ...THEMES].map((t) => (
                <Link
                  key={t.id || "all"}
                  href={link({ theme: t.id })}
                  aria-current={theme === t.id ? "page" : undefined}
                  className={clsx("rounded-full border px-3 py-1 text-sm", theme === t.id ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-200 text-neutral-700 hover:border-neutral-400")}
                >
                  {t.name}
                </Link>
              ))}
            </nav>
            <nav aria-label="Sort" className="inline-flex gap-1 rounded-lg border border-neutral-200 bg-white p-1">
              {SORTS.map((s) => (
                <Link
                  key={s.id}
                  href={link({ sort: s.id === "popular" ? "" : s.id })}
                  aria-current={activeSort === s.id ? "page" : undefined}
                  className={clsx("rounded-md px-3 py-1 text-sm", activeSort === s.id ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100")}
                >
                  {s.label}
                </Link>
              ))}
            </nav>
          </div>

          {designs.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-neutral-300 px-6 py-16 text-center">
              <h2 className="text-lg font-medium text-neutral-900">{q || theme ? "No designs match that" : "No community designs yet"}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-neutral-600">
                {q || theme ? "Try a different search, or clear the filters." : "Be the first: style your portfolio in the editor's Design tab, then share the look here."}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                {(q || theme) && <Link href="/community" className={buttonClass({ variant: "outline" })}>Clear filters</Link>}
                <Link href="/community/publish" className={buttonClass()}>Share your design</Link>
              </div>
            </div>
          ) : (
            <>
              <p className="mt-6 text-sm text-neutral-500">{designs.length} design{designs.length === 1 ? "" : "s"}{q && <> matching “{q}”</>}</p>
              <div className="mt-4 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {designs.map((d) => <DesignCard key={d.id} design={d} author={d.author.name} />)}
              </div>
            </>
          )}

          <p className="mt-14 text-sm text-neutral-500">
            Designs only change colours, fonts, light or dark, and section layout. They can&apos;t run code or see anyone&apos;s details. Everything here is free for now; paid designs are coming.
          </p>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
