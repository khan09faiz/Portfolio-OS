import Link from "next/link";
import { Button } from "@/components/ui/button";
import { THEMES } from "@/lib/themes";
import ThemeToggle from "@/components/ui/theme-toggle";

const FEATURES = [
  {
    title: "Resume to website in minutes",
    description: "Upload a PDF or DOCX resume and watch it become a structured, editable profile.",
  },
  {
    title: "AI that respects your facts",
    description: "Content is rewritten for clarity, never invented. Your dates, titles and skills stay accurate.",
  },
  {
    title: "Genuinely different themes",
    description: "Minimal, Developer, Modern Professional and Creative — distinct layouts, not just color swaps.",
  },
  {
    title: "Live, instant preview",
    description: "Every edit reflects immediately across desktop, tablet and mobile previews.",
  },
  {
    title: "One click to publish",
    description: "Get a public URL at portfolioos.com/u/your-name the moment you're ready to share.",
  },
  {
    title: "Full control",
    description: "Reorder sections, hide what you don't need, and edit every word before it goes live.",
  },
];

const STEPS = [
  { title: "Upload", description: "Add your resume or fill in your details manually." },
  { title: "Organize", description: "AI structures your experience, projects and skills into clean sections." },
  { title: "Customize", description: "Pick a theme, tune colors and typography, reorder sections." },
  { title: "Publish", description: "Get a public link you can share anywhere." },
];

const FAQS = [
  {
    q: "Do I need to know how to code?",
    a: "No. Upload your resume or enter your details manually, then customize visually. No HTML or CSS required.",
  },
  {
    q: "Will the AI make up information about me?",
    a: "No. The AI only rewrites and organizes the information you provide — it never invents employers, dates, skills or metrics.",
  },
  {
    q: "Can I use my own domain?",
    a: "Custom domains are planned. Every portfolio ships with a free portfolioos.com/u/your-name URL today.",
  },
  {
    q: "Can I have more than one portfolio?",
    a: "Yes. Create multiple portfolios under one account, each with its own theme, content and published URL.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <span className="text-lg font-semibold tracking-tight">Portfolio OS</span>
          <nav className="hidden items-center gap-8 text-sm text-neutral-600 md:flex">
            <a href="#how-it-works" className="hover:text-neutral-900">How it works</a>
            <a href="#themes" className="hover:text-neutral-900">Templates</a>
            <a href="#pricing" className="hover:text-neutral-900">Pricing</a>
            <a href="#faq" className="hover:text-neutral-900">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/login" className="text-sm font-medium text-neutral-700 hover:text-neutral-900">
              Log in
            </Link>
            <Link href="/signup">
              <Button size="sm">Create my portfolio</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-neutral-900 md:text-5xl">
            Your portfolio. Your story. Built in minutes.
          </h1>
          <p className="mt-5 text-lg text-neutral-600">
            Turn your resume into a stunning personal website. Upload your details, choose your
            style, and let AI do the rest.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup">
              <Button size="lg">Create my portfolio</Button>
            </Link>
            <a href="#themes">
              <Button size="lg" variant="outline">Explore templates</Button>
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 shadow-sm">
          <div className="rounded-xl bg-white p-6 shadow-md">
            <div className="h-3 w-24 rounded-full bg-neutral-900" />
            <div className="mt-4 h-6 w-48 rounded bg-neutral-900" />
            <div className="mt-2 h-3 w-64 rounded bg-neutral-200" />
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 rounded-lg bg-neutral-100" />
              ))}
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-3 w-full rounded bg-neutral-100" />
              <div className="h-3 w-5/6 rounded bg-neutral-100" />
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-t border-neutral-200 bg-neutral-50 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-2xl font-semibold text-neutral-900">How it works</h2>
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
            {STEPS.map((step, i) => (
              <div key={step.title}>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900 text-sm font-medium text-white">
                  {i + 1}
                </div>
                <h3 className="mt-4 font-medium text-neutral-900">{step.title}</h3>
                <p className="mt-1 text-sm text-neutral-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-2xl font-semibold text-neutral-900">Everything you need</h2>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl border border-neutral-200 p-6">
                <h3 className="font-medium text-neutral-900">{f.title}</h3>
                <p className="mt-2 text-sm text-neutral-600">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="themes" className="border-t border-neutral-200 bg-neutral-50 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-2xl font-semibold text-neutral-900">Themes with real identity</h2>
          <p className="mt-2 text-sm text-neutral-600">
            Every theme is a distinct layout and typographic system, not a recolored template.
          </p>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-4">
            {THEMES.map((theme) => (
              <div key={theme.id} className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                <div
                  className="flex h-28 items-center justify-center gap-1.5"
                  style={{ background: theme.palette[0] }}
                >
                  {theme.palette.map((c) => (
                    <span key={c} className="h-3 w-3 rounded-full" style={{ background: c }} />
                  ))}
                </div>
                <div className="p-4">
                  <h3 className="font-medium text-neutral-900">{theme.name}</h3>
                  <p className="mt-1 text-xs text-neutral-600">{theme.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-2xl font-semibold text-neutral-900">Pricing</h2>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {[
              { name: "Free", price: "$0", features: ["1 published portfolio", "All core themes", "Portfolio OS subdomain"] },
              { name: "Pro", price: "$9/mo", features: ["Unlimited portfolios", "AI content assistant", "Priority support"] },
              { name: "Teams", price: "Contact us", features: ["Custom domains", "Shared branding", "Analytics"] },
            ].map((plan) => (
              <div key={plan.name} className="rounded-2xl border border-neutral-200 p-6">
                <h3 className="font-medium text-neutral-900">{plan.name}</h3>
                <p className="mt-2 text-3xl font-semibold text-neutral-900">{plan.price}</p>
                <ul className="mt-4 space-y-2 text-sm text-neutral-600">
                  {plan.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="border-t border-neutral-200 bg-neutral-50 py-20">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="text-2xl font-semibold text-neutral-900">Frequently asked questions</h2>
          <div className="mt-8 space-y-6">
            {FAQS.map((item) => (
              <div key={item.q}>
                <h3 className="font-medium text-neutral-900">{item.q}</h3>
                <p className="mt-1 text-sm text-neutral-600">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-neutral-200 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-neutral-500 md:flex-row">
          <span>© {new Date().getFullYear()} Portfolio OS</span>
          <div className="flex gap-6">
            <a href="#how-it-works" className="hover:text-neutral-900">How it works</a>
            <a href="#pricing" className="hover:text-neutral-900">Pricing</a>
            <a href="#faq" className="hover:text-neutral-900">FAQ</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
