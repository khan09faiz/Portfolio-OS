/**
 * Merge newly imported data (a newer resume, a LinkedIn paste, GitHub) into
 * an existing profile without duplicating anything or overwriting edits the
 * person has made. Existing values win; new items are appended; matching
 * items only get their empty fields filled and new bullet points added.
 */
import type { ProfileContent, SkillGroup } from "../types";

const key = (...parts: (string | undefined)[]) =>
  parts.map((p) => (p ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()).join("|");

export type MergeSummary = { added: Record<string, number>; updated: number; skillsAdded: string[] };

function mergeList<T extends { id: string }>(
  existing: T[],
  incoming: T[] | undefined,
  identity: (item: T) => string,
  label: string,
  summary: MergeSummary
): T[] {
  const out = existing.map((e) => ({ ...e }));
  for (const item of incoming ?? []) {
    const id = identity(item);
    if (!id.replace(/\|/g, "").trim()) continue;
    const match = out.find((e) => identity(e) === id);
    if (!match) {
      out.push(item);
      summary.added[label] = (summary.added[label] ?? 0) + 1;
      continue;
    }
    let changed = false;
    const m = match as Record<string, unknown>;
    for (const [k, v] of Object.entries(item)) {
      if (k === "id" || v === undefined || v === "" || v === null) continue;
      const cur = m[k];
      if (Array.isArray(v)) {
        const list = Array.isArray(cur) ? [...cur] : [];
        for (const x of v) if (!list.some((y) => key(String(y)) === key(String(x)))) list.push(x);
        if (list.length !== (Array.isArray(cur) ? cur.length : 0)) {
          m[k] = list;
          changed = true;
        }
      } else if (cur === undefined || cur === "" || cur === null) {
        m[k] = v;
        changed = true;
      }
    }
    if (changed) summary.updated++;
  }
  return out;
}

function mergeSkills(existing: SkillGroup[], incoming: SkillGroup[] | undefined, summary: MergeSummary): SkillGroup[] {
  const out = existing.map((g) => ({ ...g, skills: [...g.skills] }));
  const have = new Set(out.flatMap((g) => g.skills.map((s) => s.toLowerCase())));
  for (const g of incoming ?? []) {
    const fresh = g.skills.filter((s) => !have.has(s.toLowerCase()));
    if (!fresh.length) continue;
    fresh.forEach((s) => have.add(s.toLowerCase()));
    summary.skillsAdded.push(...fresh);
    const target = out.find((x) => x.category.toLowerCase() === g.category.toLowerCase());
    if (target) target.skills.push(...fresh);
    else out.push({ ...g, skills: fresh });
  }
  return out;
}

export function mergeProfiles(existing: ProfileContent, incoming: Partial<ProfileContent>): { profile: ProfileContent; summary: MergeSummary } {
  const summary: MergeSummary = { added: {}, updated: 0, skillsAdded: [] };
  const fill = <K extends keyof ProfileContent>(k: K): ProfileContent[K] => {
    const cur = existing[k];
    const next = incoming[k];
    if ((cur === undefined || cur === "") && next !== undefined && next !== "") {
      summary.updated++;
      return next as ProfileContent[K];
    }
    return cur;
  };
  const social = { ...existing.social };
  for (const [k, v] of Object.entries(incoming.social ?? {})) {
    const sk = k as keyof NonNullable<ProfileContent["social"]>;
    if (v && !social[sk]) {
      social[sk] = v;
      summary.updated++;
    }
  }

  const profile: ProfileContent = {
    ...existing,
    fullName: fill("fullName") ?? "",
    headline: fill("headline"),
    summary: fill("summary"),
    email: fill("email"),
    phone: fill("phone"),
    location: fill("location"),
    social,
    experience: mergeList(existing.experience, incoming.experience, (e) => key(e.company, e.role), "jobs", summary),
    education: mergeList(existing.education, incoming.education, (e) => key(e.institution, e.degree), "education", summary),
    projects: mergeList(existing.projects, incoming.projects, (p) => key(p.title), "projects", summary),
    publications: mergeList(existing.publications, incoming.publications, (p) => key(p.title), "publications", summary),
    achievements: mergeList(existing.achievements, incoming.achievements, (a) => key(a.title), "achievements", summary),
    customSections: mergeList(existing.customSections ?? [], incoming.customSections, (c) => key(c.title), "sections", summary),
    skills: mergeSkills(existing.skills, incoming.skills, summary),
  };
  return { profile, summary };
}

export function describeMerge(s: MergeSummary): string {
  const parts = Object.entries(s.added).map(([k, n]) => `${n} ${n === 1 ? k.replace(/s$/, "") : k}`);
  if (s.skillsAdded.length) parts.push(`${s.skillsAdded.length} skill${s.skillsAdded.length === 1 ? "" : "s"}`);
  const added = parts.length ? `Added ${parts.join(", ")}` : "No new items";
  return s.updated ? `${added}; filled in ${s.updated} empty field${s.updated === 1 ? "" : "s"}.` : `${added}.`;
}
