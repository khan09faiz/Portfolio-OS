import clsx from "clsx";
import {
  normalizeDesign,
  normalizeProfile,
  type DesignSettings,
  type ProfileContent,
  type SectionId,
} from "@/lib/types";
import { visibleSections } from "./section-visibility";
import { readableAccent } from "@/lib/color";
import { fontStack } from "@/lib/font-options";
import { safeHref } from "@/lib/safe-url";

export default function PortfolioView({
  profile: rawProfile,
  design: rawDesign,
}: {
  profile: ProfileContent;
  design: DesignSettings;
}) {
  const profile = normalizeProfile(rawProfile);
  const design = normalizeDesign(rawDesign);
  const sections = visibleSections(profile, design.sectionOrder, design.hiddenSections);
  const props: LayoutProps = {
    profile,
    design,
    hero: sections.includes("hero"),
    // The hero always leads; every other section follows the user's order.
    body: sections.filter((s) => s !== "hero"),
  };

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
    <div
      className={clsx(design.mode === "dark" ? "pf-dark" : "pf-light", "@container min-h-full bg-white text-neutral-900")}
      style={{ fontFamily: fontStack(design.fontFamily) }}
    >
      {layout}
    </div>
  );
}

type LayoutProps = {
  profile: ProfileContent;
  design: DesignSettings;
  hero: boolean;
  body: SectionId[];
};

type Renderers = Partial<Record<SectionId, () => React.ReactNode>>;

function Ordered({ ids, render }: { ids: SectionId[]; render: Renderers }) {
  return (
    <>
      {ids.map((id) => (
        // `contents` keeps layouts unchanged; the tag lets live-site analytics see which sections were read.
        <div key={id} data-section={id} className="contents">
          {render[id]?.()}
        </div>
      ))}
    </>
  );
}

function dateRange(start?: string, end?: string, current?: boolean) {
  if (!start && !end) return null;
  return `${start ?? ""}${start ? " — " : ""}${current || !end ? "Present" : end}`;
}

function Ext({ href, children, className, style }: { href?: string; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const safe = safeHref(href);
  if (!safe) return null;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" className={clsx("underline-offset-2 hover:underline", className)} style={style}>
      {children}
    </a>
  );
}

function SocialLinks({ profile, className = "" }: { profile: ProfileContent; className?: string }) {
  const links = [
    { key: "github", label: "GitHub", href: profile.social?.github },
    { key: "linkedin", label: "LinkedIn", href: profile.social?.linkedin },
    { key: "website", label: "Website", href: profile.social?.website },
    { key: "twitter", label: "X / Twitter", href: profile.social?.twitter },
  ].filter((l) => safeHref(l.href));
  if (links.length === 0) return null;
  return (
    <div className={className}>
      {links.map((l) => (
        <Ext key={l.key} href={l.href}>
          {l.label}
        </Ext>
      ))}
    </div>
  );
}

function Photo({ profile, className }: { profile: ProfileContent; className: string }) {
  const src = safeHref(profile.photoUrl);
  if (!src) return null;
  // User-supplied remote URL; next/image would need an open remotePatterns proxy.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={profile.fullName} className={clsx("object-cover", className)} />;
}

function Paragraphs({ text, className }: { text?: string; className?: string }) {
  if (!text) return null;
  return (
    <>
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i} className={clsx("whitespace-pre-line", i > 0 && "mt-3", className)}>
          {p}
        </p>
      ))}
    </>
  );
}

function Bullets({ items, className }: { items?: string[]; className?: string }) {
  const list = (items ?? []).filter(Boolean);
  if (list.length === 0) return null;
  return (
    <ul className={clsx("mt-2 list-disc space-y-1 pl-5", className)}>
      {list.map((a, i) => (
        <li key={i}>{a}</li>
      ))}
    </ul>
  );
}

/* ---------------- Minimal ---------------- */
function MinimalLayout({ profile, design, hero, body }: LayoutProps) {
  const accent = readableAccent(design.accentColor, design.mode);
  const render: Renderers = {
    about: () => (
      <Section title="About">
        <Paragraphs text={profile.summary} className="leading-relaxed text-neutral-700" />
      </Section>
    ),
    experience: () => (
      <Section title="Experience">
        <div className="space-y-6">
          {profile.experience.map((e) => (
            <div key={e.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="font-medium">
                  {e.role} · {e.company}
                  {e.employmentType && <span className="font-normal text-neutral-500"> · {e.employmentType}</span>}
                </h3>
                <span className="text-sm text-neutral-500">{dateRange(e.startDate, e.endDate, e.current)}</span>
              </div>
              <Paragraphs text={e.description} className="mt-1 text-sm text-neutral-700" />
              <Bullets items={e.achievements} className="text-sm text-neutral-700" />
            </div>
          ))}
        </div>
      </Section>
    ),
    projects: () => (
      <Section title="Projects">
        <div className="space-y-6">
          {profile.projects.map((p) => (
            <div key={p.id}>
              <h3 className="font-medium">{p.title}</h3>
              <Paragraphs text={p.description} className="mt-1 text-sm text-neutral-700" />
              {p.technologies?.length ? (
                <p className="mt-1 text-xs text-neutral-500">{p.technologies.join(" · ")}</p>
              ) : null}
              <div className="mt-1 flex gap-3 text-sm" style={{ color: accent }}>
                <Ext href={p.githubUrl}>Code</Ext>
                <Ext href={p.demoUrl}>Live demo</Ext>
              </div>
            </div>
          ))}
        </div>
      </Section>
    ),
    skills: () => (
      <Section title="Skills">
        <div className="space-y-2">
          {profile.skills.map((s) => (
            <p key={s.id} className="text-sm">
              {s.category && <span className="font-medium">{s.category}: </span>}
              {s.skills.join(", ")}
            </p>
          ))}
        </div>
      </Section>
    ),
    education: () => (
      <Section title="Education">
        <div className="space-y-3">
          {profile.education.map((e) => (
            <div key={e.id}>
              <h3 className="font-medium">{e.institution}</h3>
              <p className="text-sm text-neutral-600">
                {[e.degree, dateRange(e.startDate, e.endDate)].filter(Boolean).join(" · ")}
              </p>
              {e.achievements && <p className="mt-1 text-sm text-neutral-700">{e.achievements}</p>}
            </div>
          ))}
        </div>
      </Section>
    ),
    research: () => (
      <Section title="Research & Publications">
        <div className="space-y-4">
          {profile.publications.map((p) => (
            <div key={p.id}>
              <h3 className="font-medium">
                {safeHref(p.link) ? <Ext href={p.link}>{p.title}</Ext> : p.title}
              </h3>
              {p.authors && <p className="text-sm text-neutral-600">{p.authors}</p>}
              <p className="text-sm text-neutral-500">{[p.venue, p.date].filter(Boolean).join(", ")}</p>
              {p.summary && <p className="mt-1 text-sm text-neutral-700">{p.summary}</p>}
            </div>
          ))}
        </div>
      </Section>
    ),
    achievements: () => (
      <Section title="Achievements">
        <ul className="space-y-2 text-sm text-neutral-700">
          {profile.achievements.map((a) => (
            <li key={a.id}>
              <span className="font-medium text-neutral-900">{a.title}</span>
              {a.date && <span className="text-neutral-500"> · {a.date}</span>}
              {a.description && <p>{a.description}</p>}
            </li>
          ))}
        </ul>
      </Section>
    ),
    custom: () => (
      <>
        {profile.customSections?.map((c) => (
          <Section key={c.id} title={c.title}>
            <Paragraphs text={c.body} className="leading-relaxed text-neutral-700" />
          </Section>
        ))}
      </>
    ),
    contact: () => (
      <Section title="Contact">
        {profile.email && (
          <a href={`mailto:${profile.email}`} className="text-sm underline-offset-2 hover:underline" style={{ color: accent }}>
            {profile.email}
          </a>
        )}
        {profile.phone && <p className="mt-1 text-sm text-neutral-600">{profile.phone}</p>}
        <SocialLinks profile={profile} className="mt-2 flex flex-wrap gap-4 text-sm" />
      </Section>
    ),
  };

  return (
    <div className="mx-auto max-w-2xl px-6 py-20 text-neutral-900">
      {hero && (
        <header className="mb-16">
          <Photo profile={profile} className="mb-6 h-20 w-20 rounded-full" />
          <h1 className="text-4xl font-semibold tracking-tight">{profile.fullName}</h1>
          {profile.headline && <p className="mt-2 text-lg text-neutral-600">{profile.headline}</p>}
          {profile.location && <p className="mt-1 text-sm text-neutral-500">{profile.location}</p>}
          <SocialLinks profile={profile} className="mt-4 flex flex-wrap gap-4 text-sm" />
        </header>
      )}
      <Ordered ids={body} render={render} />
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

function DeveloperLayout({ profile, design, hero, body }: LayoutProps) {
  const accent = readableAccent(design.accentColor, design.mode);
  const render: Renderers = {
    about: () => (
      <DevSection title="about.md" accent={accent}>
        <Paragraphs text={profile.summary} className="leading-relaxed" />
      </DevSection>
    ),
    projects: () => (
      <DevSection title="projects/" accent={accent}>
        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
          {profile.projects.map((p) => (
            <div key={p.id} className="rounded-lg border border-[var(--dev-border)] p-4">
              <h3 className="font-semibold text-[var(--dev-heading)]">{p.title}</h3>
              <Paragraphs text={p.description} className="mt-1 text-sm text-[var(--dev-muted)]" />
              {p.technologies?.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.technologies.map((t) => (
                    <span key={t} className="rounded-full border border-[var(--dev-border)] px-2 py-0.5 text-xs" style={{ color: accent }}>
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="mt-3 flex gap-3 text-sm" style={{ color: accent }}>
                <Ext href={p.githubUrl}>github →</Ext>
                <Ext href={p.demoUrl}>demo →</Ext>
              </div>
            </div>
          ))}
        </div>
      </DevSection>
    ),
    experience: () => (
      <DevSection title="experience.log" accent={accent}>
        <div className="space-y-5">
          {profile.experience.map((e) => (
            <div key={e.id}>
              <h3 className="font-semibold text-[var(--dev-heading)]">
                {e.role} @ {e.company}
              </h3>
              <p className="text-xs text-[var(--dev-muted)]">
                {[dateRange(e.startDate, e.endDate, e.current), e.employmentType].filter(Boolean).join(" · ")}
              </p>
              <Paragraphs text={e.description} className="mt-1 text-sm" />
              <Bullets items={e.achievements} className="text-sm" />
            </div>
          ))}
        </div>
      </DevSection>
    ),
    skills: () => (
      <DevSection title="stack.json" accent={accent}>
        <div className="space-y-2 text-sm">
          {profile.skills.map((s) => (
            <p key={s.id}>
              <span style={{ color: accent }}>{s.category || "skills"}:</span> [{s.skills.join(", ")}]
            </p>
          ))}
        </div>
      </DevSection>
    ),
    education: () => (
      <DevSection title="education.yml" accent={accent}>
        <div className="space-y-2 text-sm">
          {profile.education.map((e) => (
            <p key={e.id}>
              {e.institution} — {e.degree}
              {dateRange(e.startDate, e.endDate) && (
                <span className="text-[var(--dev-muted)]"> ({dateRange(e.startDate, e.endDate)})</span>
              )}
            </p>
          ))}
        </div>
      </DevSection>
    ),
    research: () => (
      <DevSection title="research.bib" accent={accent}>
        <div className="space-y-3 text-sm">
          {profile.publications.map((p) => (
            <div key={p.id}>
              <p className="text-[var(--dev-heading)]">
                {safeHref(p.link) ? <Ext href={p.link}>{p.title}</Ext> : p.title}
              </p>
              <p className="text-[var(--dev-muted)]">{[p.authors, p.venue, p.date].filter(Boolean).join(" · ")}</p>
            </div>
          ))}
        </div>
      </DevSection>
    ),
    achievements: () => (
      <DevSection title="achievements.txt" accent={accent}>
        <div className="space-y-1 text-sm">
          {profile.achievements.map((a) => (
            <p key={a.id}>
              ★ {a.title}
              {a.date && <span className="text-[var(--dev-muted)]"> ({a.date})</span>}
            </p>
          ))}
        </div>
      </DevSection>
    ),
    custom: () => (
      <>
        {profile.customSections?.map((c) => (
          <DevSection key={c.id} title={`${c.title.toLowerCase().replace(/\s+/g, "-") || "notes"}.md`} accent={accent}>
            <Paragraphs text={c.body} className="text-sm leading-relaxed" />
          </DevSection>
        ))}
      </>
    ),
    contact: () => (
      <DevSection title="contact.sh" accent={accent}>
        {profile.email && (
          <p className="text-sm">
            $ mail{" "}
            <a href={`mailto:${profile.email}`} style={{ color: accent }} className="underline-offset-2 hover:underline">
              {profile.email}
            </a>
          </p>
        )}
        <SocialLinks profile={profile} className="mt-2 flex flex-wrap gap-4 text-sm" />
      </DevSection>
    ),
  };

  return (
    <div
      className="min-h-screen bg-[var(--dev-bg)] px-6 py-16 text-[var(--dev-fg)]"
      style={DEV_PALETTES[design.mode === "dark" ? "dark" : "light"] as React.CSSProperties}
    >
      <div className="mx-auto max-w-3xl">
        {hero && (
          <header className="mb-14 flex items-start gap-6 border-b border-[var(--dev-border)] pb-8">
            <div className="flex-1">
              <p className="text-sm" style={{ color: accent }}>
                ~/{profile.fullName?.toLowerCase().replace(/\s+/g, "-")}
              </p>
              <h1 className="mt-2 text-3xl font-bold text-[var(--dev-heading)]">{profile.fullName}</h1>
              {profile.headline && <p className="mt-2 text-[var(--dev-muted)]">{"// "}{profile.headline}</p>}
              <SocialLinks profile={profile} className="mt-4 flex flex-wrap gap-4 text-sm" />
            </div>
            <Photo profile={profile} className="h-20 w-20 rounded-lg border border-[var(--dev-border)]" />
          </header>
        )}
        <Ordered ids={body} render={render} />
      </div>
    </div>
  );
}

function DevSection({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-sm font-semibold" style={{ color: accent }}>
        # {title}
      </h2>
      {children}
    </section>
  );
}

/* ---------------- Modern Professional ---------------- */
const SIDEBAR_SECTIONS: SectionId[] = ["skills", "education"];

function ProfessionalLayout({ profile, design, hero, body }: LayoutProps) {
  const accent = readableAccent(design.accentColor, design.mode);
  const render: Renderers = {
    skills: () => (
      <div className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Skills</h2>
        <div className="mt-2 space-y-3">
          {profile.skills.map((s) => (
            <div key={s.id}>
              {s.category && <p className="text-sm font-medium">{s.category}</p>}
              <p className="text-sm text-neutral-600">{s.skills.join(", ")}</p>
            </div>
          ))}
        </div>
      </div>
    ),
    education: () => (
      <div className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Education</h2>
        <div className="mt-2 space-y-3">
          {profile.education.map((e) => (
            <div key={e.id}>
              <p className="text-sm font-medium">{e.institution}</p>
              <p className="text-sm text-neutral-600">{e.degree}</p>
              {dateRange(e.startDate, e.endDate) && (
                <p className="text-xs text-neutral-500">{dateRange(e.startDate, e.endDate)}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    ),
    about: () => (
      <ProSection title="Summary" accent={accent}>
        <Paragraphs text={profile.summary} className="leading-relaxed text-neutral-700" />
      </ProSection>
    ),
    experience: () => (
      <ProSection title="Experience" accent={accent}>
        <div className="space-y-6">
          {profile.experience.map((e) => (
            <div key={e.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="font-semibold">
                  {e.role}, {e.company}
                </h3>
                <span className="text-sm text-neutral-500">{dateRange(e.startDate, e.endDate, e.current)}</span>
              </div>
              {e.employmentType && <p className="text-xs text-neutral-500">{e.employmentType}</p>}
              <Paragraphs text={e.description} className="mt-1 text-sm text-neutral-700" />
              <Bullets items={e.achievements} className="text-sm text-neutral-700" />
            </div>
          ))}
        </div>
      </ProSection>
    ),
    projects: () => (
      <ProSection title="Projects" accent={accent}>
        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
          {profile.projects.map((p) => (
            <div key={p.id} className="rounded-xl border border-neutral-200 p-4">
              <h3 className="font-semibold">{p.title}</h3>
              <Paragraphs text={p.description} className="mt-1 text-sm text-neutral-600" />
              {p.technologies?.length ? (
                <p className="mt-2 text-xs text-neutral-500">{p.technologies.join(" · ")}</p>
              ) : null}
              <div className="mt-2 flex gap-3 text-sm font-medium" style={{ color: accent }}>
                <Ext href={p.githubUrl}>Source</Ext>
                <Ext href={p.demoUrl}>Live</Ext>
              </div>
            </div>
          ))}
        </div>
      </ProSection>
    ),
    research: () => (
      <ProSection title="Research & Publications" accent={accent}>
        <div className="space-y-3">
          {profile.publications.map((p) => (
            <div key={p.id} className="text-sm">
              <p className="font-medium">
                {safeHref(p.link) ? <Ext href={p.link}>{p.title}</Ext> : p.title}
              </p>
              <p className="text-neutral-600">{[p.authors, p.venue, p.date].filter(Boolean).join(" · ")}</p>
            </div>
          ))}
        </div>
      </ProSection>
    ),
    achievements: () => (
      <ProSection title="Achievements" accent={accent}>
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
          {profile.achievements.map((a) => (
            <li key={a.id}>
              {a.title}
              {a.date && <span className="text-neutral-500"> ({a.date})</span>}
              {a.description && <span className="text-neutral-600"> — {a.description}</span>}
            </li>
          ))}
        </ul>
      </ProSection>
    ),
    custom: () => (
      <>
        {profile.customSections?.map((c) => (
          <ProSection key={c.id} title={c.title} accent={accent}>
            <Paragraphs text={c.body} className="leading-relaxed text-neutral-700" />
          </ProSection>
        ))}
      </>
    ),
    contact: () => (
      <ProSection title="Contact" accent={accent}>
        {profile.email && (
          <a href={`mailto:${profile.email}`} className="text-sm underline-offset-2 hover:underline">
            {profile.email}
          </a>
        )}
      </ProSection>
    ),
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-10 px-6 py-16 @3xl:grid-cols-[280px_1fr]">
        <aside className="@3xl:border-r @3xl:border-neutral-200 @3xl:pr-8">
          {hero && (
            <div>
              <Photo profile={profile} className="mb-4 h-24 w-24 rounded-xl" />
              <h1 className="text-2xl font-bold">{profile.fullName}</h1>
              {profile.headline && (
                <p className="mt-1 font-medium" style={{ color: accent }}>
                  {profile.headline}
                </p>
              )}
              <div className="mt-4 space-y-1 text-sm text-neutral-600">
                {profile.email && <p>{profile.email}</p>}
                {profile.phone && <p>{profile.phone}</p>}
                {profile.location && <p>{profile.location}</p>}
              </div>
              <SocialLinks profile={profile} className="mt-4 flex flex-col gap-1 text-sm" />
            </div>
          )}
          <Ordered ids={body.filter((s) => SIDEBAR_SECTIONS.includes(s))} render={render} />
        </aside>
        <main>
          <Ordered ids={body.filter((s) => !SIDEBAR_SECTIONS.includes(s))} render={render} />
        </main>
      </div>
    </div>
  );
}

function ProSection({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-lg font-bold" style={{ color: accent }}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/* ---------------- Creative ---------------- */
function CreativeLayout({ profile, design, hero, body }: LayoutProps) {
  // Used only as a fill behind white text, never as text, so it isn't contrast-adjusted.
  const accent = design.accentColor;
  const dark = design.mode === "dark";
  const cardColors = dark ? ["#3b1f1e", "#12302c", "#2c2440"] : ["#ffe3e2", "#d5f5f0", "#ece4ff"];

  const render: Renderers = {
    about: () => (
      <CreativeSection title="About me">
        <Paragraphs text={profile.summary} className="text-lg leading-relaxed text-neutral-700" />
      </CreativeSection>
    ),
    projects: () => (
      <CreativeSection title="Selected work">
        <div className="grid grid-cols-1 gap-6 @2xl:grid-cols-2">
          {profile.projects.map((p, i) => (
            <div key={p.id} className="overflow-hidden rounded-3xl shadow-sm" style={{ background: cardColors[i % cardColors.length] }}>
              {safeHref(p.image) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={safeHref(p.image)} alt="" className="aspect-video w-full object-cover" />
              )}
              <div className="p-6">
                <h3 className="text-xl font-bold">{p.title}</h3>
                <Paragraphs text={p.description} className="mt-2 text-sm text-neutral-700" />
                {p.technologies?.length ? (
                  <p className="mt-3 text-xs font-medium uppercase tracking-wide text-neutral-500">{p.technologies.join(" / ")}</p>
                ) : null}
                <div className="mt-3 flex gap-4 text-sm font-semibold">
                  <Ext href={p.demoUrl}>View project ↗</Ext>
                  <Ext href={p.githubUrl}>Source ↗</Ext>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CreativeSection>
    ),
    experience: () => (
      <CreativeSection title="Experience">
        <div className="space-y-6">
          {profile.experience.map((e) => (
            <div key={e.id} className="border-l-4 pl-4" style={{ borderColor: accent }}>
              <h3 className="font-bold">
                {e.role} · {e.company}
              </h3>
              {dateRange(e.startDate, e.endDate, e.current) && (
                <p className="text-xs text-neutral-500">{dateRange(e.startDate, e.endDate, e.current)}</p>
              )}
              <Paragraphs text={e.description} className="mt-1 text-sm text-neutral-700" />
              <Bullets items={e.achievements} className="text-sm text-neutral-700" />
            </div>
          ))}
        </div>
      </CreativeSection>
    ),
    skills: () => (
      <CreativeSection title="Skills">
        <div className="flex flex-wrap gap-2">
          {profile.skills.flatMap((s) => s.skills).map((s, i) => (
            <span key={`${s}-${i}`} className="rounded-full px-4 py-1.5 text-sm font-medium text-[#fff]" style={{ background: accent }}>
              {s}
            </span>
          ))}
        </div>
      </CreativeSection>
    ),
    education: () => (
      <CreativeSection title="Education">
        <div className="space-y-2">
          {profile.education.map((e) => (
            <p key={e.id} className="text-neutral-700">
              <span className="font-bold text-neutral-900">{e.institution}</span> — {e.degree}
            </p>
          ))}
        </div>
      </CreativeSection>
    ),
    research: () => (
      <CreativeSection title="Writing & research">
        <div className="space-y-3">
          {profile.publications.map((p) => (
            <p key={p.id} className="text-neutral-700">
              <span className="font-bold text-neutral-900">
                {safeHref(p.link) ? <Ext href={p.link}>{p.title}</Ext> : p.title}
              </span>
              {p.venue && ` — ${p.venue}`}
            </p>
          ))}
        </div>
      </CreativeSection>
    ),
    achievements: () => (
      <CreativeSection title="Recognition">
        <ul className="list-disc space-y-1 pl-5 text-neutral-700">
          {profile.achievements.map((a) => (
            <li key={a.id}>{a.title}</li>
          ))}
        </ul>
      </CreativeSection>
    ),
    custom: () => (
      <>
        {profile.customSections?.map((c) => (
          <CreativeSection key={c.id} title={c.title}>
            <Paragraphs text={c.body} className="text-lg leading-relaxed text-neutral-700" />
          </CreativeSection>
        ))}
      </>
    ),
    contact: () => (
      <CreativeSection title="Say hello">
        {profile.email && (
          <a
            href={`mailto:${profile.email}`}
            className="inline-block rounded-full px-6 py-3 font-semibold text-[#fff]"
            style={{ background: accent }}
          >
            {profile.email}
          </a>
        )}
        <SocialLinks profile={profile} className="mt-4 flex flex-wrap gap-5 text-sm font-medium" />
      </CreativeSection>
    ),
  };

  return (
    <div className="min-h-screen text-neutral-900" style={{ background: dark ? "#16130e" : "#fffaf0" }}>
      {hero && (
        <header className="px-6 py-24 text-center" style={{ background: accent }}>
          <Photo profile={profile} className="mx-auto mb-6 h-28 w-28 rounded-full border-4 border-[#fff]/70" />
          <h1 className="text-4xl font-extrabold text-[#fff] @2xl:text-5xl">{profile.fullName}</h1>
          {profile.headline && <p className="mt-3 text-xl text-[#fff]/90">{profile.headline}</p>}
          <SocialLinks profile={profile} className="mt-6 flex flex-wrap justify-center gap-5 text-sm font-medium text-[#fff]" />
        </header>
      )}
      <div className="mx-auto max-w-4xl px-6 py-16">
        <Ordered ids={body} render={render} />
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
