"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import ThemeToggle from "@/components/ui/theme-toggle";
import Logo from "@/components/site/logo";
import { getTheme } from "@/lib/themes";
import ThemePicker from "@/components/profile/theme-picker";
import PortfolioView from "@/components/portfolio/portfolio-view";
import ImportSources, { ImportReport, type ImportResult } from "@/components/import/import-sources";
import { mergeProfiles } from "@/lib/extract/merge";
import { hasBlanks } from "@/lib/deploy/readiness";
import { EMPTY_PROFILE, defaultDesignSettings, type Education, type Experience, type ProfileContent, type Project } from "@/lib/types";
import { FIELDS, fieldById, suggestedSkills } from "./fields";

type SourceId = "resume" | "linkedin" | "github";
type StepId = "you" | "sources" | SourceId | "basics" | "about" | "experience" | "education" | "skills" | "projects" | "theme";

type Draft = {
  step: StepId;
  field: string | null;
  sources: SourceId[];
  noSources: boolean;
  profile: ProfileContent;
  themeId: string;
  themeTouched: boolean;
  reports: ImportResult[];
};

const DRAFT_KEY = "pos:onboarding:v1";
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const STEP_TITLES: Record<StepId, string> = {
  you: "About you",
  sources: "What you have",
  resume: "Your resume",
  linkedin: "LinkedIn",
  github: "GitHub",
  basics: "Basics",
  about: "Your story",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  theme: "Look & feel",
};

const SOURCES: { id: SourceId; title: string; text: string }[] = [
  { id: "resume", title: "A resume or CV", text: "PDF or Word file — we'll read it for you." },
  { id: "linkedin", title: "A LinkedIn profile", text: "Copy & paste it, or use LinkedIn's “Save to PDF”." },
  { id: "github", title: "A GitHub account", text: "We'll bring in your best public projects." },
];

function loadDraft(name: string): Draft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) return JSON.parse(raw) as Draft;
  } catch {}
  return {
    step: "you",
    field: null,
    sources: [],
    noSources: false,
    profile: { ...EMPTY_PROFILE, fullName: name },
    themeId: "minimal",
    themeTouched: false,
    reports: [],
  };
}

/**
 * Step-by-step setup. People pick what they already have (resume, LinkedIn,
 * GitHub — any, all or none); we import those, then walk through only what's
 * still missing, one small screen at a time, with a live preview alongside.
 * The draft survives a refresh.
 */
export default function OnboardingWizard({ accountName, accountEmail, initialTheme }: { accountName: string; accountEmail: string; initialTheme?: string }) {
  const router = useRouter();
  // Coming from "Use this template": that choice wins over the career default.
  const [d, setD] = useState<Draft>(() => {
    const draft = loadDraft(accountName);
    return initialTheme ? { ...draft, themeId: initialTheme, themeTouched: true } : draft;
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  }, [d]);

  const field = fieldById(d.field);
  const steps: StepId[] = useMemo(
    () => ["you", "sources", ...(["resume", "linkedin", "github"] as SourceId[]).filter((s) => d.sources.includes(s)), "basics", "about", "experience", "education", "skills", "projects", "theme"],
    [d.sources]
  );
  const index = Math.max(0, steps.indexOf(d.step));
  const p = d.profile;

  const set = (patch: Partial<Draft>) => setD((cur) => ({ ...cur, ...patch }));
  const setProfile = (patch: Partial<ProfileContent>) => setD((cur) => ({ ...cur, profile: { ...cur.profile, ...patch } }));
  const go = (to: StepId) => {
    setError(null);
    set({ step: to });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const next = () => go(steps[Math.min(index + 1, steps.length - 1)]);
  const back = () => go(steps[Math.max(index - 1, 0)]);

  function onImported(r: ImportResult) {
    setD((cur) => ({
      ...cur,
      profile: mergeProfiles(cur.profile, r.profile).profile,
      reports: [...cur.reports, r],
    }));
  }

  async function create() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/portfolios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: p.fullName || "My portfolio", themeId: d.themeId, content: p }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Couldn't create your portfolio.");
      localStorage.removeItem(DRAFT_KEY);
      router.push(`/portfolio/${body.portfolio.id}/edit`);
    } catch (err) {
      setCreating(false);
      setError(err instanceof Error ? err.message : "Couldn't create your portfolio.");
    }
  }

  function startOver() {
    if (!window.confirm("Start over? What you've entered here will be cleared.")) return;
    localStorage.removeItem(DRAFT_KEY);
    setD(loadDraft(accountName));
  }

  const preview = useMemo(() => defaultDesignSettings(d.themeId), [d.themeId]);
  const lastReport = d.reports.filter((r) => (d.step === "resume" ? r.source === "file" : d.step === "linkedin" ? r.source === "text" : r.source === "github")).at(-1);

  // ------------------------------------------------------------ step bodies

  let body: React.ReactNode = null;
  let canContinue = true;
  let continueLabel = "Continue";
  let skippable = false;

  switch (d.step) {
    case "you":
      canContinue = p.fullName.trim().length >= 2 && Boolean(d.field);
      body = (
        <>
          <StepHeading title="Let's build your portfolio" text="A few quick questions, then we'll do the heavy lifting. You can change anything later." />
          <Label htmlFor="ob-name">Your full name</Label>
          <Input id="ob-name" autoFocus value={p.fullName} onChange={(e) => setProfile({ fullName: e.target.value })} placeholder="e.g. Priya Sharma" autoComplete="name" />
          <p className="mb-2 mt-6 text-xs font-medium text-neutral-600">What do you do?</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {FIELDS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={d.field === f.id}
                onClick={() => set({ field: f.id, themeId: d.themeTouched ? d.themeId : f.theme })}
                className={clsx(
                  "rounded-xl border px-3 py-2.5 text-left transition-colors",
                  d.field === f.id ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-200 bg-white hover:border-neutral-400"
                )}
              >
                <span className="block text-sm font-medium">{f.label}</span>
                <span className={clsx("block text-[11px]", d.field === f.id ? "text-neutral-300" : "text-neutral-500")}>{f.hint}</span>
              </button>
            ))}
          </div>
        </>
      );
      break;

    case "sources":
      canContinue = d.sources.length > 0 || d.noSources;
      body = (
        <>
          <StepHeading title="What do you already have?" text="Pick all that apply. We'll pull your details from them so you type less. No problem if you have none." />
          <div className="space-y-2">
            {SOURCES.map((s) => {
              const on = d.sources.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set({ noSources: false, sources: on ? d.sources.filter((x) => x !== s.id) : [...d.sources, s.id] })}
                  className={clsx("flex w-full items-center gap-3 rounded-xl border p-4 text-left", on ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 bg-white hover:border-neutral-400")}
                >
                  <Check on={on} />
                  <span>
                    <span className="block text-sm font-medium text-neutral-900">{s.title}</span>
                    <span className="block text-xs text-neutral-500">{s.text}</span>
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={d.noSources}
              onClick={() => set({ noSources: !d.noSources, sources: [] })}
              className={clsx("flex w-full items-center gap-3 rounded-xl border p-4 text-left", d.noSources ? "border-neutral-900 bg-neutral-50" : "border-dashed border-neutral-300 bg-white hover:border-neutral-400")}
            >
              <Check on={d.noSources} />
              <span>
                <span className="block text-sm font-medium text-neutral-900">None of these</span>
                <span className="block text-xs text-neutral-500">That&apos;s fine — we&apos;ll walk you through it step by step.</span>
              </span>
            </button>
          </div>
        </>
      );
      break;

    case "resume":
    case "linkedin":
    case "github":
      skippable = true;
      continueLabel = lastReport ? "Continue" : "Skip this";
      body = (
        <>
          <StepHeading
            title={d.step === "resume" ? "Add your resume" : d.step === "linkedin" ? "Bring in your LinkedIn" : "Connect your GitHub"}
            text={
              d.step === "github"
                ? "Type your username. We only read public repositories."
                : "We copy your details exactly — nothing is made up. You'll check everything next."
            }
          />
          {lastReport && <ImportReport result={lastReport} />}
          <ImportSources compact only={d.step === "resume" ? "file" : d.step === "linkedin" ? "text" : "github"} onResult={onImported} />
        </>
      );
      break;

    case "basics":
      canContinue = (p.headline ?? "").trim().length >= 3;
      body = (
        <>
          <StepHeading title="The basics" text="Your headline is the first thing visitors read. Keep it short and clear." />
          <Label htmlFor="ob-headline">Headline</Label>
          <Input id="ob-headline" autoFocus value={p.headline ?? ""} onChange={(e) => setProfile({ headline: e.target.value })} placeholder={field.headlines[0]} />
          <Chips label="Examples" items={field.headlines} onPick={(h) => setProfile({ headline: h })} />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ob-loc">City, country <span className="font-normal text-neutral-400">(optional)</span></Label>
              <Input id="ob-loc" value={p.location ?? ""} onChange={(e) => setProfile({ location: e.target.value })} placeholder="Bengaluru, India" />
            </div>
            <div>
              <Label htmlFor="ob-email">Contact email</Label>
              <Input id="ob-email" type="email" value={p.email ?? ""} onChange={(e) => setProfile({ email: e.target.value })} placeholder={accountEmail} />
            </div>
            <div>
              <Label htmlFor="ob-li">LinkedIn <span className="font-normal text-neutral-400">(optional)</span></Label>
              <Input id="ob-li" value={p.social?.linkedin ?? ""} onChange={(e) => setProfile({ social: { ...p.social, linkedin: e.target.value } })} placeholder="linkedin.com/in/you" />
            </div>
            <div>
              <Label htmlFor="ob-web">Website or GitHub <span className="font-normal text-neutral-400">(optional)</span></Label>
              <Input id="ob-web" value={p.social?.website ?? p.social?.github ?? ""} onChange={(e) => setProfile({ social: { ...p.social, website: e.target.value } })} placeholder="yoursite.com" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="ob-photo">Photo link <span className="font-normal text-neutral-400">(optional)</span></Label>
              <Input id="ob-photo" value={p.photoUrl ?? ""} onChange={(e) => setProfile({ photoUrl: e.target.value })} placeholder="https://… (e.g. your LinkedIn or GitHub photo)" />
            </div>
          </div>
          <p className="mt-3 text-xs text-neutral-500">Phone numbers stay private unless you choose to show one when you put the site online.</p>
        </>
      );
      break;

    case "about": {
      const blanks = hasBlanks(p.summary ?? "");
      canContinue = (p.summary ?? "").trim().length >= 30 && !blanks;
      body = (
        <>
          <StepHeading title="Tell your story" text="Two or three sentences: what you do, who you help, and what you're proudest of." />
          <Textarea autoFocus rows={6} value={p.summary ?? ""} onChange={(e) => setProfile({ summary: e.target.value })} placeholder={field.starters[0]} aria-label="About you" />
          <Chips
            label="Need a start? Tap one, then replace the [brackets]"
            items={field.starters}
            onPick={(s) => setProfile({ summary: [(p.summary ?? "").trim(), s].filter(Boolean).join(" ") })}
          />
          <p className={clsx("mt-2 text-xs", blanks ? "text-amber-700 dark:text-amber-400" : "text-neutral-500")}>
            {blanks
              ? "Replace the [bracketed] parts with your own words to continue."
              : `${(p.summary ?? "").trim().length < 30 ? `${30 - (p.summary ?? "").trim().length} more characters to go` : "Looks good."}`}
          </p>
        </>
      );
      break;
    }

    case "experience":
      skippable = true;
      continueLabel = p.experience.length ? "Continue" : "I don't have work experience yet";
      body = (
        <>
          <StepHeading title="Where have you worked?" text="Jobs, internships, freelance and volunteering all count. Newest first." />
          <ExperienceEditor items={p.experience} onChange={(experience) => setProfile({ experience })} />
        </>
      );
      break;

    case "education":
      skippable = true;
      continueLabel = p.education.length ? "Continue" : "Skip";
      body = (
        <>
          <StepHeading title="Education" text="Degrees, diplomas, certifications — whatever's relevant." />
          <EducationEditor items={p.education} onChange={(education) => setProfile({ education })} />
        </>
      );
      break;

    case "skills":
      skippable = true;
      continueLabel = "Continue";
      body = (
        <>
          <StepHeading title="Your skills" text="Add the skills you actually use. Tap suggestions to add them." />
          <SkillsEditor profile={p} suggestions={suggestedSkills(field)} onChange={(skills) => setProfile({ skills })} />
        </>
      );
      break;

    case "projects":
      skippable = true;
      continueLabel = p.projects.length ? "Continue" : "Skip";
      body = (
        <>
          <StepHeading title={field.projectsLabel} text={field.projectsHint} />
          <ProjectEditor items={p.projects} onChange={(projects) => setProfile({ projects })} />
        </>
      );
      break;

    case "theme":
      continueLabel = creating ? "Creating…" : "Create my portfolio";
      canContinue = !creating && p.fullName.trim().length >= 2;
      body = (
        <>
          <StepHeading title="Pick a look" text={d.themeTouched ? `You picked ${getTheme(d.themeId).name}. Any of these works, and you can switch any time from the editor.` : `We recommend ${getTheme(field.theme).name} for ${field.label.toLowerCase()}, but any of them works and you can switch any time.`} />
          <ThemePicker value={d.themeId} onChange={(themeId) => set({ themeId, themeTouched: true })} profile={p} />
        </>
      );
      break;
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo href="/dashboard" label="Save and go to dashboard" />
          <div className="flex items-center gap-3">
            <button onClick={startOver} className="text-xs text-neutral-500 hover:text-neutral-900">Start over</button>
            <ThemeToggle />
            <Link href="/dashboard" className="text-sm text-neutral-500 hover:text-neutral-900">Save & exit</Link>
          </div>
        </div>
        <div className="h-1 bg-neutral-100" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={index + 1} aria-label="Setup progress">
          <div className="h-1 bg-brand transition-[width] duration-300" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <main>
          <p className="mb-4 text-sm text-neutral-500">
            Step {index + 1} of {steps.length}: <span className="font-medium text-neutral-800">{STEP_TITLES[d.step]}</span>
            <span className="text-neutral-400"> (saved as you go)</span>
          </p>
          <div>
            <Card className="p-6 sm:p-8">{body}</Card>
            {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
            <div className="mt-5 flex items-center justify-between gap-3">
              <Button type="button" variant="ghost" onClick={back} disabled={index === 0}>
                Back
              </Button>
              <div className="flex items-center gap-2">
                {skippable && continueLabel === "Continue" && (
                  <Button type="button" variant="ghost" onClick={next}>Skip</Button>
                )}
                <Button
                  type="button"
                  onClick={() => (d.step === "theme" ? create() : next())}
                  disabled={!canContinue}
                  variant={skippable && continueLabel !== "Continue" ? "outline" : "primary"}
                >
                  {continueLabel}
                </Button>
              </div>
            </div>
          </div>
        </main>

        <aside className="hidden lg:block" aria-label="Live preview">
          <div className="sticky top-24">
            <p className="mb-2 text-xs font-medium text-neutral-500">Live preview</p>
            <div className="h-[620px] overflow-y-auto rounded-2xl border border-neutral-200 bg-white shadow-sm">
              <PortfolioView profile={{ ...p, fullName: p.fullName || "Your name" }} design={preview} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ pieces

function StepHeading({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl">{title}</h1>
      <p className="mt-1 text-sm text-neutral-600">{text}</p>
    </div>
  );
}

function Check({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={clsx("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs", on ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300")}>
      {on ? "✓" : ""}
    </span>
  );
}

function Chips({ label, items, onPick }: { label: string; items: string[]; onPick: (s: string) => void }) {
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-[11px] font-medium text-neutral-500">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((s) => (
          <button key={s} type="button" onClick={() => onPick(s)} className="rounded-full border border-neutral-200 px-3 py-1 text-xs text-neutral-700 hover:border-neutral-500">
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

function ItemCard({ title, subtitle, onEdit, onRemove }: { title: string; subtitle?: string; onEdit: () => void; onRemove: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-neutral-900">{title}</p>
        {subtitle && <p className="truncate text-xs text-neutral-500">{subtitle}</p>}
      </div>
      <div className="flex shrink-0 gap-1">
        <Button type="button" size="sm" variant="ghost" onClick={onEdit}>Edit</Button>
        <Button type="button" size="sm" variant="ghost" className="text-red-600" onClick={onRemove} aria-label={`Remove ${title}`}>Remove</Button>
      </div>
    </div>
  );
}

/** Generic "list of cards + one item form" used by experience, education and projects. */
function ListEditor<T extends { id: string }>({
  items,
  onChange,
  blank,
  addLabel,
  summary,
  form,
  valid,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  blank: () => T;
  addLabel: string;
  summary: (item: T) => { title: string; subtitle?: string };
  form: (item: T, set: (patch: Partial<T>) => void) => React.ReactNode;
  valid: (item: T) => boolean;
}) {
  const [editing, setEditing] = useState<T | null>(items.length ? null : blank());
  const save = () => {
    if (!editing || !valid(editing)) return;
    onChange(items.some((i) => i.id === editing.id) ? items.map((i) => (i.id === editing.id ? editing : i)) : [...items, editing]);
    setEditing(null);
  };
  return (
    <div className="space-y-2">
      {items.map((item) => {
        const s = summary(item);
        return editing?.id === item.id ? null : (
          <ItemCard key={item.id} title={s.title} subtitle={s.subtitle} onEdit={() => setEditing(item)} onRemove={() => onChange(items.filter((i) => i.id !== item.id))} />
        );
      })}
      {editing ? (
        <div className="rounded-xl border border-neutral-300 bg-neutral-50 p-4">
          <div className="grid gap-3 sm:grid-cols-2">{form(editing, (patch) => setEditing({ ...editing, ...patch }))}</div>
          <div className="mt-3 flex justify-end gap-2">
            {items.length > 0 && <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>}
            <Button type="button" size="sm" onClick={save} disabled={!valid(editing)}>Save</Button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setEditing(blank())} className="w-full rounded-xl border border-dashed border-neutral-300 py-3 text-sm font-medium text-neutral-700 hover:border-neutral-500">
          + {addLabel}
        </button>
      )}
    </div>
  );
}

function ExperienceEditor({ items, onChange }: { items: Experience[]; onChange: (v: Experience[]) => void }) {
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      addLabel={items.length ? "Add another" : "Add a job"}
      blank={() => ({ id: uid(), company: "", role: "", startDate: "", endDate: "", current: false, achievements: [] })}
      valid={(e) => Boolean(e.role.trim() && e.company.trim())}
      summary={(e) => ({ title: `${e.role || "Role"} · ${e.company || "Company"}`, subtitle: [e.startDate, e.current ? "Present" : e.endDate].filter(Boolean).join(" – ") })}
      form={(e, set) => (
        <>
          <div><Label>Job title</Label><Input value={e.role} onChange={(x) => set({ role: x.target.value })} placeholder="Marketing Executive" /></div>
          <div><Label>Company</Label><Input value={e.company} onChange={(x) => set({ company: x.target.value })} placeholder="Company name" /></div>
          <div><Label>Started</Label><Input value={e.startDate ?? ""} onChange={(x) => set({ startDate: x.target.value })} placeholder="Jan 2022" /></div>
          <div>
            <Label>Ended</Label>
            <Input value={e.current ? "" : e.endDate ?? ""} disabled={e.current} onChange={(x) => set({ endDate: x.target.value })} placeholder={e.current ? "Present" : "Mar 2024"} />
            <label className="mt-1.5 flex items-center gap-2 text-xs text-neutral-600">
              <input type="checkbox" checked={Boolean(e.current)} onChange={(x) => set({ current: x.target.checked })} /> I work here now
            </label>
          </div>
          <div className="sm:col-span-2">
            <Label>What did you do? <span className="font-normal text-neutral-400">(one point per line)</span></Label>
            <Textarea
              rows={4}
              value={(e.achievements ?? []).join("\n")}
              onChange={(x) => set({ achievements: x.target.value.split("\n") })}
              onBlur={(x) => set({ achievements: x.target.value.split("\n").map((l) => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean) })}
              placeholder={"Led a team of …\nIncreased … by …"}
            />
          </div>
        </>
      )}
    />
  );
}

function EducationEditor({ items, onChange }: { items: Education[]; onChange: (v: Education[]) => void }) {
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      addLabel={items.length ? "Add another" : "Add education"}
      blank={() => ({ id: uid(), institution: "", degree: "", startDate: "", endDate: "" })}
      valid={(e) => Boolean(e.institution.trim() || e.degree.trim())}
      summary={(e) => ({ title: e.degree || e.institution, subtitle: [e.degree ? e.institution : "", e.endDate].filter(Boolean).join(" · ") })}
      form={(e, set) => (
        <>
          <div><Label>School / college</Label><Input value={e.institution} onChange={(x) => set({ institution: x.target.value })} placeholder="University name" /></div>
          <div><Label>Degree or course</Label><Input value={e.degree} onChange={(x) => set({ degree: x.target.value })} placeholder="B.Com, MBA, B.Tech …" /></div>
          <div><Label>From</Label><Input value={e.startDate ?? ""} onChange={(x) => set({ startDate: x.target.value })} placeholder="2018" /></div>
          <div><Label>To</Label><Input value={e.endDate ?? ""} onChange={(x) => set({ endDate: x.target.value })} placeholder="2022" /></div>
          <div className="sm:col-span-2"><Label>Grade or highlights <span className="font-normal text-neutral-400">(optional)</span></Label><Input value={e.achievements ?? ""} onChange={(x) => set({ achievements: x.target.value })} placeholder="CGPA 8.4, Dean's list" /></div>
        </>
      )}
    />
  );
}

function ProjectEditor({ items, onChange }: { items: Project[]; onChange: (v: Project[]) => void }) {
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      addLabel={items.length ? "Add another" : "Add one"}
      blank={() => ({ id: uid(), title: "", description: "", technologies: [] })}
      valid={(x) => Boolean(x.title.trim())}
      summary={(x) => ({ title: x.title, subtitle: x.description })}
      form={(x, set) => (
        <>
          <div className="sm:col-span-2"><Label>Name</Label><Input value={x.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Festive season campaign" /></div>
          <div className="sm:col-span-2"><Label>What was it, and what happened?</Label><Textarea rows={3} value={x.description ?? ""} onChange={(e) => set({ description: e.target.value })} placeholder="The goal, your part, and the result." /></div>
          <div><Label>Link <span className="font-normal text-neutral-400">(optional)</span></Label><Input value={x.demoUrl ?? ""} onChange={(e) => set({ demoUrl: e.target.value })} placeholder="https://…" /></div>
          <div><Label>Image link <span className="font-normal text-neutral-400">(optional)</span></Label><Input value={x.image ?? ""} onChange={(e) => set({ image: e.target.value })} placeholder="https://…/image.jpg" /></div>
        </>
      )}
    />
  );
}

function SkillsEditor({ profile, suggestions, onChange }: { profile: ProfileContent; suggestions: string[]; onChange: (skills: ProfileContent["skills"]) => void }) {
  const [input, setInput] = useState("");
  const all = profile.skills.flatMap((g) => g.skills);
  const has = (s: string) => all.some((x) => x.toLowerCase() === s.toLowerCase());

  const add = (raw: string) => {
    const items = raw.split(",").map((s) => s.trim()).filter((s) => s && !has(s));
    if (!items.length) return;
    const groups = profile.skills.length ? profile.skills.map((g) => ({ ...g, skills: [...g.skills] })) : [{ id: uid(), category: "Skills", skills: [] as string[] }];
    groups[groups.length - 1].skills.push(...items);
    onChange(groups);
  };
  const remove = (s: string) => onChange(profile.skills.map((g) => ({ ...g, skills: g.skills.filter((x) => x !== s) })).filter((g) => g.skills.length));

  return (
    <div>
      <div className="flex gap-2">
        <Input
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(input);
              setInput("");
            }
          }}
          placeholder="Type a skill and press Enter"
          aria-label="Add a skill"
        />
        <Button type="button" variant="outline" onClick={() => { add(input); setInput(""); }} disabled={!input.trim()}>Add</Button>
      </div>
      {all.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {all.map((s) => (
            <span key={s} className="inline-flex items-center gap-1 rounded-full bg-neutral-900 py-1 pl-3 pr-1.5 text-xs text-white">
              {s}
              <button type="button" onClick={() => remove(s)} aria-label={`Remove ${s}`} className="rounded-full px-1 text-neutral-300 hover:text-white">✕</button>
            </span>
          ))}
        </div>
      )}
      <Chips label="Suggestions — tap to add" items={suggestions.filter((s) => !has(s)).slice(0, 16)} onPick={add} />
    </div>
  );
}
