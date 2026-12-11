import type { Metadata } from "next";
import Link from "next/link";
import { HELP_ARTICLES, HELP_TOPICS } from "@/lib/help";
import { currentUserId } from "@/lib/auth";
import MarketingHeader from "@/components/site/marketing-header";
import MarketingFooter from "@/components/site/marketing-footer";
import AppHeader from "@/components/site/app-header";
import HelpSearch from "@/components/site/help-search";
import HashOpener from "@/components/site/hash-opener";

export const metadata: Metadata = {
  title: "Help center | Portfolio OS",
  description: "How to create, edit, deploy and track your portfolio website.",
};

export default async function HelpPage() {
  const userId = await currentUserId().catch(() => null);
  return (
    <div className="flex min-h-screen flex-col">
      {/* Signed-in people keep their app header, so the dashboard is one click away. */}
      {userId ? <AppHeader userId={userId} active="help" /> : <MarketingHeader active="help" />}
      <main className="flex-1">
        <section className="border-b border-neutral-200 bg-neutral-50">
          <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
            <h1 className="font-display text-4xl font-medium tracking-tight text-neutral-900">How can we help?</h1>
            <p className="mt-3 text-neutral-600">Short answers about making, publishing and tracking your portfolio.</p>
            <div className="mt-6">
              <HelpSearch articles={HELP_ARTICLES} topics={HELP_TOPICS} />
            </div>
          </div>
        </section>

        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="Help topics" className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="text-sm font-semibold text-neutral-900">Topics</h2>
            <ul className="mt-3 flex flex-wrap gap-2 lg:block lg:space-y-1">
              {HELP_TOPICS.map((t) => (
                <li key={t.id}>
                  <a href={`#topic-${t.id}`} className="block rounded-md border border-neutral-200 px-3 py-1.5 text-sm text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 lg:border-0 lg:px-2">
                    {t.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="max-w-2xl space-y-14">
            {HELP_TOPICS.map((t) => (
              <section key={t.id} id={`topic-${t.id}`} aria-labelledby={`topic-${t.id}-h`}>
                <h2 id={`topic-${t.id}-h`} className="text-xl font-semibold text-neutral-900">{t.title}</h2>
                <p className="mt-1 text-sm text-neutral-500">{t.blurb}</p>
                <div className="mt-5 divide-y divide-neutral-200 border-y border-neutral-200">
                  {HELP_ARTICLES.filter((a) => a.topic === t.id).map((a) => (
                    <details key={a.id} id={a.id} className="group py-1">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-[15px] font-medium text-neutral-900 [&::-webkit-details-marker]:hidden">
                        {a.title}
                        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-open:rotate-45" aria-hidden><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                      </summary>
                      <div className="space-y-3 pb-5 text-[15px] leading-relaxed text-neutral-700">
                        {a.body.map((para, i) => <p key={i}>{para}</p>)}
                        {a.steps && (
                          <ol className="list-decimal space-y-1.5 pl-5 marker:text-neutral-400">
                            {a.steps.map((s, i) => <li key={i}>{s}</li>)}
                          </ol>
                        )}
                        {a.link && (
                          <Link href={a.link.href} className="inline-block font-medium text-brand underline-offset-4 hover:underline">{a.link.label}</Link>
                        )}
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>
      <MarketingFooter />
      <HashOpener />
    </div>
  );
}
