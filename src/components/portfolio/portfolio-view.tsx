import clsx from "clsx";
import type { DesignSettings, ProfileContent, SectionId } from "@/lib/types";
import { visibleSections } from "./section-visibility";
import { readableAccent } from "@/lib/color";

export default function PortfolioView({
  profile,
  design,
}: {
  profile: ProfileContent;
  design: DesignSettings;
}) {
  const sections = visibleSections(profile, design.sectionOrder, design.hiddenSections);
  const props = { profile, design, sections };

  let layout: React.ReactNode;
  switch (design.themeId) {
    case "developer":
      layout = <DeveloperLayout {...props} />;
      break;
    case "modern-professional":
      layout = <ProfessionalLayout {...props} />;
      break;
    case "creative":
      layout = <CreativeLayout {...props} />;
      break;
    default:
      layout = <MinimalLayout {...props} />;
  }

  // Scope the portfolio to its own light/dark mode, independent of the app UI's.
  return (
    <div className={clsx(design.mode === "dark" ? "pf-dark" : "pf-light", "min-h-full bg-white text-neutral-900")}>
      {layout}
    </div>
  );
}

type LayoutProps = { profile: ProfileContent; design: DesignSettings; sections: SectionId[] };

function SocialLinks({ profile, className = "" }: { profile: ProfileContent; className?: string }) {
  const links = [
    { key: "github", label: "GitHub", href: profile.social?.github },
    { key: "linkedin", label: "LinkedIn", href: profile.social?.linkedin },
    { key: "website", label: "Website", href: profile.social?.website },
    { key: "twitter", label: "Twitter", href: profile.social?.twitter },
  ].filter((l) => l.href);

  if (links.length === 0) return null;
  return (
    <div className={className}>
      {links.map((l) => (
        <a key={l.key} href={l.href} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
          {l.label}
        </a>
      ))}
    </div>
  );
}

/* ---------------- Minimal ---------------- */
function MinimalLayout({ profile, design, sections }: LayoutProps) {
  const accent = readableAccent(design.accentColor, design.mode);
  return (
    <div className="mx-auto max-w-2xl px-6 py-20 font-sans text-neutral-900">
      {sections.includes("hero") && (
        <header className="mb-16">
          <h1 className="text-4xl font-semibold tracking-tight">{profile.fullName}</h1>
          {profile.headline && <p className="mt-2 text-lg text-neutral-600">{profile.headline}</p>}
          <SocialLinks profile={profile} className="mt-4 flex gap-4 text-sm" />
        </header>
      )}
      {sections.includes("about") && (
        <Section title="About">
          <p className="leading-relaxed text-neutral-700">{profile.summary}</p>
        </Section>
      )}
      {sections.includes("experience") && (
        <Section title="Experience">
          <div className="space-y-6">
            {profile.experience.map((e) => (
              <div key={e.id}>
                <div className="flex items-baseline justify-between">
                  <h3 className="font-medium">{e.role} · {e.company}</h3>
                  <span className="text-sm text-neutral-500">{e.startDate} — {e.endDate ?? "Present"}</span>
                </div>
                {e.description && <p className="mt-1 text-sm text-neutral-700">{e.description}</p>}
              </div>
            ))}
          </div>
        </Section>
      )}
      {sections.includes("projects") && (
        <Section title="Projects">
          <div className="space-y-6">
            {profile.projects.map((p) => (
              <div key={p.id}>
                <h3 className="font-medium">{p.title}</h3>
                {p.description && <p className="mt-1 text-sm text-neutral-700">{p.description}</p>}
                <div className="mt-1 flex gap-3 text-sm" style={{ color: accent }}>
                  {p.githubUrl && <a href={p.githubUrl} target="_blank" rel="noreferrer">Code</a>}
                  {p.demoUrl && <a href={p.demoUrl} target="_blank" rel="noreferrer">Live demo</a>}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}
      {sections.includes("skills") && (
        <Section title="Skills">
          <div className="space-y-2">
            {profile.skills.map((s) => (
              <p key={s.id} className="text-sm"><span className="font-medium">{s.category}:</span> {s.skills.join(", ")}</p>
            ))}
          </div>
        </Section>
      )}
      {sections.includes("education") && (
        <Section title="Education">
          <div className="space-y-3">
            {profile.education.map((e) => (
              <div key={e.id}>
                <h3 className="font-medium">{e.institution}</h3>
                <p className="text-sm text-neutral-600">{e.degree} · {e.startDate}—{e.endDate}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
      {sections.includes("research") && (
        <Section title="Research & Publications">
          <div className="space-y-3">
            {profile.publications.map((p) => (
              <div key={p.id}>
                <h3 className="font-medium">{p.title}</h3>
                <p className="text-sm text-neutral-600">{p.venue} {p.date}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
      {sections.includes("achievements") && (
        <Section title="Achievements">
          <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
            {profile.achievements.map((a) => <li key={a.id}>{a.title}</li>)}
          </ul>
        </Section>
      )}
      {sections.includes("contact") && (
        <Section title="Contact">
          <p className="text-sm">{profile.email}</p>
          <SocialLinks profile={profile} className="mt-2 flex gap-4 text-sm" />
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-12">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-neutral-500">{title}</h2>
      {children}
    </section>
  );
}

/* ---------------- Developer ---------------- */
const DEV_PALETTES = {
  dark: { "--dev-bg": "#0d1117", "--dev-fg": "#c9d1d9", "--dev-muted": "#8b949e", "--dev-border": "#30363d", "--dev-heading": "#ffffff" },
  light: { "--dev-bg": "#ffffff", "--dev-fg": "#1f2328", "--dev-muted": "#59636e", "--dev-border": "#d1d9e0", "--dev-heading": "#1f2328" },
} as const;

function DeveloperLayout({ profile, design, sections }: LayoutProps) {
  const accent = readableAccent(design.accentColor, design.mode);
  return (
    <div
      className="min-h-screen bg-[var(--dev-bg)] px-6 py-16 font-mono text-[var(--dev-fg)]"
      style={DEV_PALETTES[design.mode === "dark" ? "dark" : "light"] as React.CSSProperties}
    >
      <div className="mx-auto max-w-3xl">
        {sections.includes("hero") && (
          <header className="mb-14 border-b border-[var(--dev-border)] pb-8">
            <p className="text-sm" style={{ color: accent }}>~/{profile.fullName?.toLowerCase().replace(/\s+/g, "-")}</p>
            <h1 className="mt-2 text-3xl font-bold text-[var(--dev-heading)]">{profile.fullName}</h1>
            {profile.headline && <p className="mt-2 text-[var(--dev-muted)]">{"// "}{profile.headline}</p>}
            <SocialLinks profile={profile} className="mt-4 flex gap-4 text-sm" />
          </header>
        )}
        {sections.includes("about") && (
          <DevSection title="about.md" accent={accent}>
            <p className="leading-relaxed text-[var(--dev-fg)]">{profile.summary}</p>
          </DevSection>
        )}
        {sections.includes("projects") && (
          <DevSection title="projects/" accent={accent}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {profile.projects.map((p) => (
                <div key={p.id} className="rounded-lg border border-[var(--dev-border)] p-4">
                  <h3 className="font-semibold text-[var(--dev-heading)]">{p.title}</h3>
                  {p.description && <p className="mt-1 text-sm text-[var(--dev-muted)]">{p.description}</p>}
                  {p.technologies && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.technologies.map((t) => (
                        <span key={t} className="rounded-full border border-[var(--dev-border)] px-2 py-0.5 text-xs" style={{ color: accent }}>{t}</span>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 flex gap-3 text-sm" style={{ color: accent }}>
                    {p.githubUrl && <a href={p.githubUrl} target="_blank" rel="noreferrer">github →</a>}
                    {p.demoUrl && <a href={p.demoUrl} target="_blank" rel="noreferrer">demo →</a>}
                  </div>
                </div>
              ))}
            </div>
          </DevSection>
        )}
        {sections.includes("experience") && (
          <DevSection title="experience.log" accent={accent}>
            <div className="space-y-5">
              {profile.experience.map((e) => (
                <div key={e.id}>
                  <h3 className="font-semibold text-[var(--dev-heading)]">{e.role} @ {e.company}</h3>
                  <p className="text-xs text-[var(--dev-muted)]">{e.startDate} — {e.endDate ?? "Present"}</p>
                  {e.description && <p className="mt-1 text-sm text-[var(--dev-fg)]">{e.description}</p>}
                </div>
              ))}
            </div>
          </DevSection>
        )}
        {sections.includes("skills") && (
          <DevSection title="stack.json" accent={accent}>
            <div className="space-y-2 text-sm">
              {profile.skills.map((s) => (
                <p key={s.id}><span style={{ color: accent }}>{s.category}:</span> [{s.skills.join(", ")}]</p>
              ))}
            </div>
          </DevSection>
        )}
        {sections.includes("education") && (
          <DevSection title="education.yml" accent={accent}>
            {profile.education.map((e) => (
              <p key={e.id} className="text-sm">{e.institution} — {e.degree}</p>
            ))}
          </DevSection>
        )}
        {sections.includes("research") && (
          <DevSection title="research.bib" accent={accent}>
            {profile.publications.map((p) => (
              <p key={p.id} className="text-sm">{p.title} — {p.venue}</p>
            ))}
          </DevSection>
        )}
        {sections.includes("achievements") && (
          <DevSection title="achievements.txt" accent={accent}>
            {profile.achievements.map((a) => <p key={a.id} className="text-sm">★ {a.title}</p>)}
          </DevSection>
        )}
        {sections.includes("contact") && (
          <DevSection title="contact.sh" accent={accent}>
            <p className="text-sm">$ echo {profile.email}</p>
            <SocialLinks profile={profile} className="mt-2 flex gap-4 text-sm" />
          </DevSection>
        )}
      </div>
    </div>
  );
}

function DevSection({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-sm font-semibold" style={{ color: accent }}># {title}</h2>
      {children}
    </section>
  );
}

/* ---------------- Modern Professional ---------------- */
function ProfessionalLayout({ profile, design, sections }: LayoutProps) {
  const accent = readableAccent(design.accentColor, design.mode);
  return (
    <div className="min-h-screen bg-white font-sans text-neutral-900">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-10 px-6 py-16 md:grid-cols-[280px_1fr]">
        <aside className="md:border-r md:border-neutral-200 md:pr-8">
          {sections.includes("hero") && (
            <div>
              <h1 className="text-2xl font-bold">{profile.fullName}</h1>
              {profile.headline && <p className="mt-1 font-medium" style={{ color: accent }}>{profile.headline}</p>}
              <div className="mt-4 space-y-1 text-sm text-neutral-600">
                {profile.email && <p>{profile.email}</p>}
                {profile.phone && <p>{profile.phone}</p>}
                {profile.location && <p>{profile.location}</p>}
              </div>
              <SocialLinks profile={profile} className="mt-4 flex flex-col gap-1 text-sm" />
            </div>
          )}
          {sections.includes("skills") && (
            <div className="mt-8">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Skills</h2>
              <div className="mt-2 space-y-3">
                {profile.skills.map((s) => (
                  <div key={s.id}>
                    <p className="text-sm font-medium">{s.category}</p>
                    <p className="text-sm text-neutral-600">{s.skills.join(", ")}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {sections.includes("education") && (
            <div className="mt-8">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Education</h2>
              <div className="mt-2 space-y-2">
                {profile.education.map((e) => (
                  <div key={e.id}>
                    <p className="text-sm font-medium">{e.institution}</p>
                    <p className="text-sm text-neutral-600">{e.degree}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
        <main>
          {sections.includes("about") && (
            <ProSection title="Summary" accent={accent}>
              <p className="leading-relaxed text-neutral-700">{profile.summary}</p>
            </ProSection>
          )}
          {sections.includes("experience") && (
            <ProSection title="Experience" accent={accent}>
              <div className="space-y-6">
                {profile.experience.map((e) => (
                  <div key={e.id}>
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-semibold">{e.role}, {e.company}</h3>
                      <span className="text-sm text-neutral-500">{e.startDate} — {e.endDate ?? "Present"}</span>
                    </div>
                    {e.description && <p className="mt-1 text-sm text-neutral-700">{e.description}</p>}
                  </div>
                ))}
              </div>
            </ProSection>
          )}
          {sections.includes("projects") && (
            <ProSection title="Projects" accent={accent}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {profile.projects.map((p) => (
                  <div key={p.id} className="rounded-xl border border-neutral-200 p-4">
                    <h3 className="font-semibold">{p.title}</h3>
                    {p.description && <p className="mt-1 text-sm text-neutral-600">{p.description}</p>}
                  </div>
                ))}
              </div>
            </ProSection>
          )}
          {sections.includes("research") && (
            <ProSection title="Research & Publications" accent={accent}>
              {profile.publications.map((p) => (
                <p key={p.id} className="text-sm text-neutral-700">{p.title} — {p.venue}</p>
              ))}
            </ProSection>
          )}
          {sections.includes("achievements") && (
            <ProSection title="Achievements" accent={accent}>
              <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
                {profile.achievements.map((a) => <li key={a.id}>{a.title}</li>)}
              </ul>
            </ProSection>
          )}
          {sections.includes("contact") && (
            <ProSection title="Contact" accent={accent}>
              <p className="text-sm">{profile.email}</p>
            </ProSection>
          )}
        </main>
      </div>
    </div>
  );
}

function ProSection({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-lg font-bold" style={{ color: accent }}>{title}</h2>
      {children}
    </section>
  );
}

/* ---------------- Creative ---------------- */
function CreativeLayout({ profile, design, sections }: LayoutProps) {
  const accent = design.accentColor;
  const dark = design.mode === "dark";
  return (
    <div className="min-h-screen font-sans text-neutral-900" style={{ background: dark ? "#16130e" : "#fffaf0" }}>
      {sections.includes("hero") && (
        <header className="px-6 py-24 text-center" style={{ background: accent }}>
          <h1 className="text-5xl font-extrabold text-[#fff]">{profile.fullName}</h1>
          {profile.headline && <p className="mt-3 text-xl text-[#fff]/90">{profile.headline}</p>}
          <SocialLinks profile={profile} className="mt-6 flex justify-center gap-5 text-sm font-medium text-[#fff]" />
        </header>
      )}
      <div className="mx-auto max-w-4xl px-6 py-16">
        {sections.includes("about") && (
          <CreativeSection title="About me">
            <p className="text-lg leading-relaxed text-neutral-700">{profile.summary}</p>
          </CreativeSection>
        )}
        {sections.includes("projects") && (
          <CreativeSection title="Selected work">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {profile.projects.map((p, i) => (
                <div
                  key={p.id}
                  className="rounded-3xl p-6 shadow-sm"
                  style={{ background: dark ? (i % 2 === 0 ? "#3b1f1e" : "#12302c") : i % 2 === 0 ? "#ffe3e2" : "#d5f5f0" }}
                >
                  <h3 className="text-xl font-bold">{p.title}</h3>
                  {p.description && <p className="mt-2 text-sm text-neutral-700">{p.description}</p>}
                </div>
              ))}
            </div>
          </CreativeSection>
        )}
        {sections.includes("experience") && (
          <CreativeSection title="Experience">
            <div className="space-y-6">
              {profile.experience.map((e) => (
                <div key={e.id} className="border-l-4 pl-4" style={{ borderColor: accent }}>
                  <h3 className="font-bold">{e.role} · {e.company}</h3>
                  {e.description && <p className="mt-1 text-sm text-neutral-700">{e.description}</p>}
                </div>
              ))}
            </div>
          </CreativeSection>
        )}
        {sections.includes("skills") && (
          <CreativeSection title="Skills">
            <div className="flex flex-wrap gap-2">
              {profile.skills.flatMap((s) => s.skills).map((s) => (
                <span key={s} className="rounded-full px-4 py-1.5 text-sm font-medium text-[#fff]" style={{ background: accent }}>{s}</span>
              ))}
            </div>
          </CreativeSection>
        )}
        {sections.includes("education") && (
          <CreativeSection title="Education">
            {profile.education.map((e) => (
              <p key={e.id} className="text-sm text-neutral-700">{e.institution} — {e.degree}</p>
            ))}
          </CreativeSection>
        )}
        {sections.includes("achievements") && (
          <CreativeSection title="Achievements">
            <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
              {profile.achievements.map((a) => <li key={a.id}>{a.title}</li>)}
            </ul>
          </CreativeSection>
        )}
        {sections.includes("contact") && (
          <CreativeSection title="Say hello">
            <p className="text-sm">{profile.email}</p>
          </CreativeSection>
        )}
      </div>
    </div>
  );
}

function CreativeSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-14">
      <h2 className="mb-5 text-2xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}
