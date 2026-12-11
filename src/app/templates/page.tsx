import type { Metadata } from "next";
import Link from "next/link";
import { THEMES } from "@/lib/themes";
import { defaultDesignSettings } from "@/lib/types";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import { listDesigns } from "@/lib/community/designs";
import { buttonClass } from "@/components/ui/button";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";
import MarketingHeader from "@/components/site/marketing-header";
import MarketingFooter from "@/components/site/marketing-footer";
import AppHeader from "@/components/site/app-header";
import DesignCard from "@/components/community/design-card";
import { currentUserId } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Portfolio templates | Portfolio OS",
  description: "Four free portfolio templates, plus designs shared by the community. Preview each one before you use it.",
};

export default async function TemplatesPage() {
  const userId = await currentUserId().catch(() => null);
  const community = await listDesigns({ sort: "popular", take: 3 });

  return (
    <div className="flex min-h-screen flex-col">
      {userId ? <AppHeader userId={userId} active="templates" /> : <MarketingHeader active="templates" />}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pb-10 pt-14 sm:px-6">
          <h1 className="max-w-2xl font-display text-4xl font-medium tracking-tight text-neutral-900 sm:text-5xl">Templates</h1>
          <p className="mt-4 max-w-xl text-lg text-neutral-600">
            Every template is free and works for any job. Preview one with sample content, then start with it. You can switch any time without losing your work.
          </p>
        </section>

        <section aria-label="Templates" className="mx-auto grid max-w-6xl gap-x-8 gap-y-12 px-4 pb-20 sm:px-6 md:grid-cols-2">
          {THEMES.map((theme) => (
            <article key={theme.id} className="group">
              <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 transition-shadow group-hover:shadow-xl">
                <ThemeThumbnail profile={SAMPLE_PROFILE} design={defaultDesignSettings(theme.id)} className="aspect-[4/3]" />
                <Link href={`/demo/${theme.id}`} aria-label={`Preview ${theme.name}`} className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand" />
              </div>
              <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-semibold text-neutral-900">{theme.name}</h2>
                    <span className="flex gap-1" aria-hidden>
                      {theme.palette.map((c) => (
                        <span key={c} className="h-3 w-3 rounded-full ring-1 ring-neutral-300" style={{ background: c }} />
                      ))}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-neutral-600">{theme.description}</p>
                  <p className="mt-1 text-xs text-neutral-500">{theme.fontFamily} type, {theme.defaultMode} by default</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link href={`/demo/${theme.id}`} className={buttonClass({ variant: "outline", size: "sm" })}>Preview</Link>
                  <Link href={`/dashboard/new?template=${theme.id}`} className={buttonClass({ size: "sm" })}>Use this template</Link>
                </div>
              </div>
            </article>
          ))}
        </section>

        <section aria-labelledby="community-h" className="border-t border-neutral-200 bg-neutral-50 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="community-h" className="font-display text-3xl font-medium tracking-tight text-neutral-900">From the community</h2>
                <p className="mt-2 max-w-lg text-neutral-600">Looks other members made from these templates. Use one in a click, or share your own.</p>
              </div>
              <div className="flex gap-2">
                <Link href="/community/publish" className={buttonClass({ variant: "outline" })}>Share your design</Link>
                <Link href="/community" className={buttonClass()}>Browse community</Link>
              </div>
            </div>
            {community.length > 0 ? (
              <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {community.map((d) => <DesignCard key={d.id} design={d} author={d.author.name} />)}
              </div>
            ) : (
              <p className="mt-8 rounded-2xl border border-dashed border-neutral-300 px-6 py-10 text-center text-sm text-neutral-600">
                No community designs yet. Style your portfolio, then be the first to share one.
              </p>
            )}
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
