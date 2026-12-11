import Link from "next/link";
import { currentUserId } from "@/lib/auth";
import { buttonClass } from "@/components/ui/button";
import { THEMES } from "@/lib/themes";
import HeroPreview from "@/components/landing/hero-preview";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";
import MarketingHeader from "@/components/site/marketing-header";
import MarketingFooter from "@/components/site/marketing-footer";
import { defaultDesignSettings } from "@/lib/types";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";

const STEPS = [
  { title: "Tell us what you have", text: "A resume, your LinkedIn, your GitHub, or nothing at all. Each one saves you typing." },
  { title: "Fill in the gaps", text: "One short question at a time, with examples for your career and a live preview beside you." },
  { title: "Deploy", text: "Pick a look and click Deploy. We check it's ready, build it, and give you a link to share." },
];

const FEATURES = [
  { title: "Nothing made up", text: "Numbers, employers and skills are only kept if they're in what you gave us. Rewrites that add facts are rejected." },
  { title: "Built for any career", text: "Marketing, sales, finance, design, engineering, students. Examples and skill suggestions follow your field." },
  { title: "Your privacy, your call", text: "Your phone number stays hidden unless you choose to show it. Visitors see your portfolio and nothing else of ours." },
  { title: "Analytics you can read", text: "Visitors, bounce rate, time on page, where people came from and what they clicked. No IP addresses stored." },
  { title: "Edit without breaking it", text: "Change things in peace; your live site only updates when you click Update site. Undo and history included." },
  { title: "Your own address", text: "Get yoursite/u/your-name instantly, change it any time, or point a domain you own at it." },
];

const FAQS = [
  { q: "Do I need a resume?", a: "No. You can import a resume, LinkedIn or GitHub, but you can also answer a few short questions instead. Every step has examples for your career." },
  { q: "Will it make up things about me?", a: "No. Everything we pull out is checked against what you gave us, and anything we're unsure about is shown to you to confirm. AI rewrites can't add numbers, companies or skills." },
  { q: "Is it really free?", a: "Yes. Every template, the editor, deploying one live site and analytics are free. One live site per account keeps it free for everyone." },
  { q: "Can I change my template later?", a: "Any time, from the editor's Design tab. Your content stays exactly as it is." },
  { q: "Will visitors see Portfolio OS branding?", a: "No. Your live site shows only your portfolio. When you're logged in, a small bar on your own site takes you back to your dashboard; visitors never see it." },
  { q: "Can I use my own domain?", a: "Yes. Add it in the editor's Publish tab and point its DNS at where Portfolio OS is hosted." },
];

export default async function LandingPage() {
  const signedIn = Boolean(await currentUserId().catch(() => null));
  const primary = signedIn ? { href: "/dashboard", label: "Go to my dashboard" } : { href: "/signup", label: "Create my portfolio" };

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingHeader />

      <main className="flex-1">
        {/* Hero: the product itself (a real, switchable portfolio) is the focal point. */}
        <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pb-20 pt-14 sm:px-6 md:grid-cols-[1fr_1.1fr] md:pt-20">
          <div>
            <h1 className="font-display text-[2.75rem] font-medium leading-[1.05] tracking-tight text-neutral-900 sm:text-6xl">
              Your resume, turned into a website people remember.
            </h1>
            <p className="mt-6 max-w-md text-lg text-neutral-600">
              Import what you have, answer a few questions, and deploy a portfolio in minutes. Free, for any career, and it never makes things up.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={primary.href} className={buttonClass({ size: "lg" })}>{primary.label}</Link>
              <Link href="/templates" className={buttonClass({ variant: "outline", size: "lg" })}>Browse templates</Link>
            </div>
            <p className="mt-4 text-sm text-neutral-500">No credit card. No code. Takes about five minutes.</p>
          </div>
          <HeroPreview />
        </section>

        <section id="how-it-works" className="border-t border-neutral-200">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="font-display text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl">How it works</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t-2 border-neutral-900 pt-5">
                <span className="font-display text-4xl text-brand">{i + 1}</span>
                <h3 className="mt-3 text-lg font-semibold text-neutral-900">{s.title}</h3>
                <p className="mt-2 text-neutral-600">{s.text}</p>
              </li>
            ))}
          </ol>
          </div>
        </section>

        <section aria-labelledby="templates-h" className="bg-neutral-50 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="templates-h" className="font-display text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl">Four looks, all free</h2>
                <p className="mt-2 max-w-lg text-neutral-600">Each is its own layout and type, not a colour swap. Switch any time without losing a word.</p>
              </div>
              <Link href="/templates" className={buttonClass({ variant: "outline" })}>See all templates</Link>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {THEMES.map((theme) => (
                <div key={theme.id} className="group relative">
                  <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-shadow group-hover:shadow-lg">
                    <ThemeThumbnail profile={SAMPLE_PROFILE} design={defaultDesignSettings(theme.id)} className="aspect-[4/3]" />
                  </div>
                  <h3 className="mt-3 font-medium text-neutral-900">
                    <Link href={`/demo/${theme.id}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-brand">
                      {theme.name}
                    </Link>
                  </h3>
                  <p className="text-sm text-neutral-600">{theme.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="font-display text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl">The details we sweated</h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <dt className="font-semibold text-neutral-900">{f.title}</dt>
                <dd className="mt-1.5 text-neutral-600">{f.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="pricing" className="border-y border-neutral-200 bg-neutral-50 py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 md:grid-cols-2">
            <div>
              <h2 className="font-display text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl">Pricing: free</h2>
              <p className="mt-3 max-w-md text-neutral-600">
                Everything here is free. To keep it that way, each account gets one live site, and you verify your email before your first deploy.
              </p>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
              <p className="flex items-baseline gap-2"><span className="text-5xl font-semibold tracking-tight text-neutral-900">$0</span><span className="text-neutral-500">forever</span></p>
              <ul className="mt-6 space-y-2.5 text-neutral-700">
                {["All four templates, light and dark", "Import from resume, LinkedIn and GitHub", "One live site, updated whenever you like", "Your own link, or your own domain", "Visitor analytics", "Up to 10 draft portfolios"].map((f) => (
                  <li key={f} className="flex gap-3">
                    <svg viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden><path d="m3 8.5 3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    {f}
                  </li>
                ))}
              </ul>
              <Link href={primary.href} className={buttonClass({ size: "lg", className: "mt-8 w-full" })}>{primary.label}</Link>
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <h2 className="font-display text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl">Questions</h2>
          <div className="mt-8 divide-y divide-neutral-200 border-y border-neutral-200">
            {FAQS.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-neutral-900 [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-open:rotate-45" aria-hidden><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                </summary>
                <p className="pb-5 text-neutral-600">{item.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-sm text-neutral-600">
            More answers in the <Link href="/help" className="font-medium text-brand underline-offset-4 hover:underline">help center</Link>.
          </p>
        </section>

        <section className="bg-[#16181d] text-[#f5f5f4]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center">
            <h2 className="max-w-xl font-display text-3xl font-medium tracking-tight sm:text-4xl">Your next opportunity might start with a link.</h2>
            <Link href={primary.href} className="inline-flex h-12 items-center rounded-lg bg-[#f5f5f4] px-6 font-medium text-[#16181d] hover:bg-white">
              {primary.label}
            </Link>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
