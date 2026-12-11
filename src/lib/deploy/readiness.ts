/**
 * "Is this portfolio ready to go live?" — shared by the deploy dialog (to show
 * a checklist) and the server (to enforce it). Required checks block a
 * deploy; recommended ones are tips.
 */
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import type { ProfileContent } from "@/lib/types";

export type ReadinessCheck = {
  id: string;
  label: string;
  ok: boolean;
  required: boolean;
  fix?: string;
};

const filled = (s?: string, min = 1) => (s ?? "").trim().length >= min;

/** Template blanks like "[your role]" left in any text the person entered. */
export function hasBlanks(value: unknown): boolean {
  if (typeof value === "string") return /\[[^\]\n]{2,40}\]/.test(value);
  if (Array.isArray(value)) return value.some(hasBlanks);
  if (value && typeof value === "object") return Object.values(value).some(hasBlanks);
  return false;
}

export function checkReadiness(p: ProfileContent): ReadinessCheck[] {
  const jobs = p.experience.filter((e) => filled(e.role) || filled(e.company));
  const projects = p.projects.filter((x) => filled(x.title));
  const schools = p.education.filter((e) => filled(e.institution) || filled(e.degree));
  const skillCount = p.skills.reduce((n, g) => n + g.skills.length, 0);
  const isSample = p.fullName.trim() === SAMPLE_PROFILE.fullName && p.summary === SAMPLE_PROFILE.summary;

  return [
    { id: "name", label: "Your name", ok: filled(p.fullName, 2), required: true, fix: "Add your full name in Basics." },
    { id: "headline", label: "A headline (what you do)", ok: filled(p.headline, 3), required: true, fix: "Add a headline, e.g. “Marketing Manager” or “Software Engineer”." },
    { id: "about", label: "A short About section", ok: filled(p.summary, 30), required: true, fix: "Write a sentence or two about yourself in About." },
    {
      id: "substance",
      label: "At least one job, project or school",
      ok: jobs.length + projects.length + schools.length > 0,
      required: true,
      fix: "Add your experience, a project, or your education.",
    },
    { id: "real", label: "Your own details (not the sample)", ok: !isSample, required: true, fix: "Replace the sample content with your own." },
    {
      id: "blanks",
      label: "No unfilled blanks like [your role]",
      ok: !hasBlanks(p),
      required: true,
      fix: "Replace the [bracketed] parts of the example text with your own words.",
    },
    { id: "skills", label: "3 or more skills", ok: skillCount >= 3, required: false, fix: "Skills help recruiters find what they're looking for." },
    { id: "photo", label: "A profile photo", ok: filled(p.photoUrl), required: false, fix: "Profiles with a photo feel more personal." },
    {
      id: "links",
      label: "A LinkedIn, GitHub or website link",
      ok: Object.values(p.social ?? {}).some((v) => filled(v)),
      required: false,
      fix: "Give visitors somewhere to learn more.",
    },
  ];
}

export const isReady = (checks: ReadinessCheck[]) => checks.every((c) => c.ok || !c.required);
