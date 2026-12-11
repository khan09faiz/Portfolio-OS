/**
 * Grounding check: every fact in an extracted profile must be traceable to
 * the person's own source text. Anything that isn't is removed, and the
 * removal is reported so the UI can say exactly what was dropped and why.
 *
 * Rules
 *  - Numbers (metrics, years, percentages, money) must appear in the source.
 *  - Names of companies, roles, schools, degrees, projects and skills must
 *    appear in the source (after normalising case/punctuation).
 *  - Free text (summaries, bullets) must be mostly made of words from the
 *    source, so a model can't slip in new claims while "rephrasing".
 *
 * The local parser copies text verbatim, so it passes trivially; this is the
 * safety net for any model output.
 */
import type { ProfileContent } from "../types";
import { skillAppearsIn } from "./lexicon";

export type GroundingWarning = { field: string; value: string; reason: string };

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9+#%$€£₹]+/g, " ")
    .trim();

/** Numbers as written, normalised: "1,200" → "1200", "45 %" → "45", "$2.5M" → "2.5". */
function numbersIn(s: string): string[] {
  return (s.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, "").replace(/\.0+$/, ""));
}

const STOP = new Set(
  "a an the and or of to in on for with by at from as is was were be been being that this these those it its into via over under using used use our my their his her we i me you your they them also across within about per than then so such more most very well new key including include includes led lead worked work working helped help".split(" ")
);

export class Grounder {
  private text: string;
  private raw: string;
  private numbers: Set<string>;
  private words: Set<string>;
  readonly warnings: GroundingWarning[] = [];

  constructor(source: string) {
    this.raw = source;
    this.text = ` ${norm(source)} `;
    this.numbers = new Set(numbersIn(source));
    // Also accept numbers with thousands separators stripped differently ("1 200").
    for (const n of numbersIn(source.replace(/(\d)\s(\d{3})\b/g, "$1$2"))) this.numbers.add(n);
    this.words = new Set(this.text.split(" ").filter(Boolean));
  }

  private drop(field: string, value: string, reason: string) {
    this.warnings.push({ field, value: value.length > 120 ? `${value.slice(0, 117)}…` : value, reason });
  }

  /** All numbers in `value` occur in the source. */
  numbersOk(value: string): boolean {
    return numbersIn(value).every((n) => this.numbers.has(n));
  }

  /** A short name/phrase that must occur in the source (allowing small formatting differences). */
  phraseOk(value: string): boolean {
    const v = norm(value);
    if (!v) return true;
    if (this.text.includes(` ${v} `)) return true;
    const tokens = v.split(" ").filter((t) => !STOP.has(t));
    if (tokens.length === 0) return true;
    const present = tokens.filter((t) => this.words.has(t)).length;
    return present / tokens.length >= 0.85 && this.numbersOk(value);
  }

  /** Free text: numbers must match, and ≥ 80% of content words must come from the source. */
  proseOk(value: string): boolean {
    if (!this.numbersOk(value)) return false;
    const tokens = norm(value).split(" ").filter((t) => t.length > 2 && !STOP.has(t));
    if (tokens.length === 0) return true;
    const present = tokens.filter((t) => this.words.has(t) || this.words.has(t.replace(/(?:ed|ing|s|es)$/, ""))).length;
    return present / tokens.length >= 0.8;
  }

  scalar(field: string, value: string | undefined, kind: "phrase" | "prose"): string | undefined {
    if (!value?.trim()) return value;
    const ok = kind === "phrase" ? this.phraseOk(value) : this.proseOk(value);
    if (ok) return value;
    this.drop(field, value, kind === "phrase" ? "not found in your document" : this.numbersOk(value) ? "wording not supported by your document" : "contains a number not in your document");
    return undefined;
  }

  /** Keep only sentences/lines of prose that are grounded. */
  prose(field: string, value: string | undefined): string | undefined {
    if (!value?.trim()) return value;
    const pieces = value.split(/(?<=[.!?])\s+|\n+/).filter((p) => p.trim());
    const kept = pieces.filter((p) => {
      if (this.proseOk(p)) return true;
      this.drop(field, p, this.numbersOk(p) ? "wording not supported by your document" : "contains a number not in your document");
      return false;
    });
    return kept.length ? kept.join(value.includes("\n") ? "\n" : " ") : undefined;
  }

  date(field: string, value: string | undefined): string | undefined {
    if (!value?.trim() || /^present$/i.test(value.trim())) return value;
    if (this.numbersOk(value)) return value;
    this.drop(field, value, "date not in your document");
    return undefined;
  }

  skill(field: string, value: string): boolean {
    if (skillAppearsIn(value, this.raw) || this.phraseOk(value)) return true;
    this.drop(field, value, "skill not mentioned in your document");
    return false;
  }
}

/** Remove everything from `profile` that can't be traced back to `source`. */
export function groundProfile(
  profile: Partial<ProfileContent>,
  source: string
): { profile: Partial<ProfileContent>; warnings: GroundingWarning[] } {
  const g = new Grounder(source);
  const p = profile;

  const out: Partial<ProfileContent> = {
    fullName: g.scalar("Name", p.fullName, "phrase") ?? "",
    headline: g.scalar("Headline", p.headline, "prose"),
    summary: g.prose("Summary", p.summary),
    email: p.email && source.toLowerCase().includes(p.email.toLowerCase()) ? p.email : g.scalar("Email", p.email, "phrase"),
    phone: phoneOk(p.phone, source) ? p.phone : g.scalar("Phone", p.phone, "phrase"),
    location: g.scalar("Location", p.location, "phrase"),
    social: Object.fromEntries(
      Object.entries(p.social ?? {}).filter(([k, url]) => {
        if (!url) return false;
        const handle = url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "").toLowerCase();
        const ok = source.toLowerCase().includes(handle) || source.toLowerCase().includes(handle.split("/").pop() ?? "\u0000");
        if (!ok) g.warnings.push({ field: `Link (${k})`, value: url, reason: "link not in your document" });
        return ok;
      })
    ),
    experience: (p.experience ?? []).flatMap((e) => {
      const label = `Experience: ${e.role || "?"} at ${e.company || "?"}`;
      const company = g.scalar(label, e.company, "phrase");
      const role = g.scalar(label, e.role, "phrase");
      if (!company && !role) return [];
      return [{
        ...e,
        company: company ?? "",
        role: role ?? "",
        startDate: g.date(label, e.startDate),
        endDate: g.date(label, e.endDate),
        description: g.prose(label, e.description),
        achievements: (e.achievements ?? []).filter((a) => g.prose(label, a) === a),
      }];
    }),
    education: (p.education ?? []).flatMap((e) => {
      const label = `Education: ${e.institution || e.degree}`;
      const institution = g.scalar(label, e.institution, "phrase");
      const degree = g.scalar(label, e.degree, "phrase");
      if (!institution && !degree) return [];
      return [{ ...e, institution: institution ?? "", degree: degree ?? "", startDate: g.date(label, e.startDate), endDate: g.date(label, e.endDate), achievements: g.prose(label, e.achievements) }];
    }),
    projects: (p.projects ?? []).flatMap((pr) => {
      const label = `Project: ${pr.title}`;
      const title = g.scalar(label, pr.title, "phrase");
      if (!title) return [];
      return [{ ...pr, title, description: g.prose(label, pr.description), technologies: (pr.technologies ?? []).filter((t) => g.skill(label, t)) }];
    }),
    skills: (p.skills ?? [])
      .map((grp) => ({ ...grp, skills: (grp.skills ?? []).filter((s) => g.skill("Skills", s)) }))
      .filter((grp) => grp.skills.length),
    publications: (p.publications ?? []).flatMap((pub) => {
      const title = g.scalar("Publication", pub.title, "phrase");
      return title ? [{ ...pub, title, summary: g.prose(`Publication: ${title}`, pub.summary), date: g.date(`Publication: ${title}`, pub.date) }] : [];
    }),
    achievements: (p.achievements ?? []).flatMap((a) => {
      const title = g.scalar("Achievement", a.title, "prose");
      return title ? [{ ...a, title, description: g.prose(`Achievement: ${title}`, a.description), date: g.date(`Achievement: ${title}`, a.date) }] : [];
    }),
    customSections: (p.customSections ?? []).flatMap((c) => {
      const body = g.prose(c.title, c.body);
      return body ? [{ ...c, body }] : [];
    }),
  };
  return { profile: out, warnings: g.warnings };
}

function phoneOk(phone: string | undefined, source: string): boolean {
  const digits = phone?.replace(/\D/g, "") ?? "";
  return digits.length === 0 || source.replace(/\D/g, "").includes(digits);
}

const COMMON_CAPS = new Set("i we our the a an in on at by for with and led built drove managed my this that".split(" "));

/** For "rewrite this text": accept the rewrite only if it adds no numbers and no new names. */
export function groundRewrite(original: string, rewritten: string): { ok: boolean; reason?: string } {
  const g = new Grounder(original);
  if (!g.numbersOk(rewritten)) {
    return { ok: false, reason: "The suggestion added a number that isn't in your text, so we kept your original." };
  }
  const origWords = new Set(norm(original).split(" "));
  const introduced: string[] = [];
  for (const m of rewritten.matchAll(/\b[A-Z][A-Za-z0-9+#.]+/g)) {
    const before = rewritten.slice(0, m.index).trimEnd();
    const sentenceStart = before === "" || /[.!?:\n•-]$/.test(before);
    const w = norm(m[0]);
    if (sentenceStart || COMMON_CAPS.has(w) || origWords.has(w)) continue;
    introduced.push(m[0]);
  }
  if (introduced.length) {
    return { ok: false, reason: `The suggestion mentioned ${[...new Set(introduced)].slice(0, 3).join(", ")}, which isn't in your text, so we kept your original.` };
  }
  return { ok: true };
}
