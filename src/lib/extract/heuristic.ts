/**
 * Local, rule-based resume/LinkedIn parser. No network, no API key, no model.
 *
 * Everything it returns is copied (trimmed, never reworded) from the input,
 * so it cannot invent employers, dates, numbers or skills. It handles
 * resumes exported from Word/Google Docs, LinkedIn's "Save to PDF", and text
 * copied straight off a LinkedIn profile page.
 */
import type {
  Achievement,
  CustomSection,
  Education,
  Experience,
  ProfileContent,
  Project,
  Publication,
  SkillGroup,
} from "../types";
import { findSkills, lookupSkill } from "./lexicon";

// ---------------------------------------------------------------- helpers

let idCounter = 0;
const nextId = () => `x${Date.now().toString(36)}${(idCounter++).toString(36)}`;

const BULLET = /^\s*(?:[•●▪‣◦○■□➢➤►▶✓✔*·]|[-–—](?=\s)|\d{1,2}[.)](?=\s))\s*/;
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DATE = `(?:${MONTH}\\s*'?\\d{2,4}|\\d{1,2}[/.-]\\d{4}|\\d{4}[/.-]\\d{1,2}|(?:19|20)\\d{2})`;
const NOW = "(?:present|current(?:ly)?|now|till date|to date|ongoing)";
const RANGE_RE = new RegExp(`(${DATE})\\s*(?:-|–|—|to|until|till|→|~)\\s*(${DATE}|${NOW})`, "i");
const SINCE_RE = new RegExp(`(?:since|from)\\s+(${DATE})`, "i");
const YEAR_RE = /\b(?:19|20)\d{2}\b/g;
const DURATION_RE = /^\(?\s*(?:\d+\s*(?:yrs?|years?|mos?|months?)\s*)+\)?$/i;
const DURATION_TAIL = /\s*[·•|(]\s*(?:\d+\s*(?:yrs?|years?|mos?|months?)\s*)+\)?\s*$/i;
const EMPLOYMENT_TYPES = /\b(full[- ]time|part[- ]time|internship|intern|contract|freelance|self[- ]employed|temporary|apprenticeship|seasonal|volunteer)\b/i;
const WORK_MODE = /^(?:remote|hybrid|on[- ]?site|in[- ]office|wfh)$/i;

const ROLE_WORDS = /\b(engineer|developer|programmer|manager|analyst|intern|trainee|associate|consultant|director|lead|head|executive|specialist|officer|designer|scientist|coordinator|representative|accountant|auditor|founder|co-?founder|president|vp|vice president|architect|administrator|assistant|researcher|teacher|teaching|professor|lecturer|tutor|writer|editor|strategist|marketer|recruiter|partner|owner|advisor|adviser|controller|cfo|ceo|cto|coo|cmo|sde|swe|sre|devops|technician|supervisor|agent|banker|trader|planner|buyer|chef|nurse|doctor|lawyer|attorney|paralegal|clerk|cashier|operator|member|fellow|volunteer|ambassador|mentor|instructor|product owner|scrum master|bdr|sdr|bde|account manager|account executive)\b/i;
const COMPANY_WORDS = /\b(inc|llc|ltd|limited|pvt|private|corp|corporation|company|co\.|technologies|technology|solutions|systems|labs|group|bank|capital|partners|consulting|ventures|studio|studios|agency|foundation|university|institute|hospital|services|global|international|pvt\. ltd|gmbh|plc)\b/i;
const INSTITUTION_WORDS = /\b(university|college|institute|institution|school|academy|polytechnic|iit|iiit|nit|bits|iim|vidyalaya|faculty|conservatory|universit[éa]|hochschule|campus)\b/i;
const DEGREE_RE = /\b(bachelor'?s?|master'?s?|b\.?\s?tech|m\.?\s?tech|b\.?\s?e\b|m\.?\s?e\b|b\.?\s?sc|m\.?\s?sc|b\.?\s?s\b|m\.?\s?s\b|b\.?\s?a\b|m\.?\s?a\b|mba|pgdm|pgp|bba|bca|mca|ph\.?\s?d|doctorate|diploma|associate'?s? degree|high school|higher secondary|senior secondary|secondary school|hsc|ssc|class\s+(?:x|xii|10|12)(?:th)?|12th|10th|cbse|icse|cfa|cpa|acca|llb|llm|mbbs|b\.?\s?com|m\.?\s?com|b\.?\s?arch|b\.?\s?des|m\.?\s?des|ged|a-levels?|gcse|certificate)\b/i;
const SCORE_RE = /\b(?:c?gpa|cpi|sgpa|grade|percentage|score)\b\s*[:\-–]?\s*[\d.]+(?:\s*\/\s*[\d.]+)?|\b\d{1,3}(?:\.\d+)?\s*%/i;

const EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,5}\)[\s.-]?)?\d[\d\s.-]{6,}\d/;
const URL_RE = /(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/[^\s,;|)]*)?/gi;

const clean = (s: string) => s.replace(/\s+/g, " ").replace(/^[\s,;:|·•\-–—]+|[\s,;:|·•\-–—]+$/g, "").trim();
const isBullet = (s: string) => BULLET.test(s);
const stripBullet = (s: string) => s.replace(BULLET, "").trim();
const endsSentence = (s: string) => /[.!?;:]$/.test(s.trim());

// ------------------------------------------------------- section headings

type SectionKey =
  | "summary" | "experience" | "education" | "skills" | "projects" | "achievements"
  | "certifications" | "publications" | "contact" | "languages" | "custom" | "ignore";

const HEADINGS: [SectionKey, string[]][] = [
  ["summary", ["summary", "about", "about me", "profile", "professional summary", "career objective", "objective", "career summary", "executive summary", "professional profile", "personal statement", "overview", "introduction"]],
  ["experience", ["experience", "work experience", "professional experience", "employment history", "work history", "employment", "career history", "relevant experience", "internships", "internship", "internship experience", "industry experience", "professional background", "experience & internships", "work"]],
  ["education", ["education", "academic background", "academics", "education & qualifications", "educational qualifications", "academic qualifications", "qualifications", "education and training", "academic details", "scholastic achievements"]],
  ["skills", ["skills", "technical skills", "top skills", "core competencies", "key skills", "competencies", "skills & tools", "tools & technologies", "technologies", "areas of expertise", "expertise", "skill set", "skillset", "skills & interests", "technical proficiency", "tools", "tech stack", "core skills", "professional skills", "hard skills", "soft skills", "key competencies", "skills summary", "technical expertise"]],
  ["projects", ["projects", "personal projects", "academic projects", "key projects", "selected projects", "side projects", "notable projects", "project experience", "project work", "major projects", "featured"]],
  ["achievements", ["achievements", "awards", "honors", "honours", "honors & awards", "honors-awards", "accomplishments", "awards & achievements", "achievements & awards", "awards and honors", "key achievements", "recognition", "scholarships"]],
  ["certifications", ["certifications", "certification", "licenses & certifications", "licenses and certifications", "certificates", "courses", "courses & certifications", "certifications & courses", "training", "professional development", "trainings"]],
  ["publications", ["publications", "research", "research & publications", "papers", "research experience", "patents", "conference papers"]],
  ["contact", ["contact", "contact information", "contact info", "personal details", "personal information"]],
  ["languages", ["languages", "languages known", "spoken languages"]],
  ["custom", ["volunteer", "volunteering", "volunteer experience", "leadership", "leadership experience", "positions of responsibility", "extracurricular", "extra-curricular activities", "extracurricular activities", "activities", "organizations", "memberships", "professional memberships", "interests", "hobbies", "hobbies & interests"]],
  ["ignore", ["references", "declaration", "recommendations", "activity", "people also viewed", "people you may know", "interests and hobbies (optional)"]],
];
const HEADING_MAP = new Map<string, SectionKey>();
for (const [key, names] of HEADINGS) for (const n of names) HEADING_MAP.set(n, key);

function headingOf(line: string): SectionKey | null {
  const t = line.trim().replace(/[:：]$/, "").replace(/\s+/g, " ").toLowerCase();
  if (t.length === 0 || t.length > 40) return null;
  return HEADING_MAP.get(t) ?? HEADING_MAP.get(t.replace(/\band\b/g, "&")) ?? null;
}

// ------------------------------------------------------- LinkedIn noise

const NOISE = [
  /^show (?:all|more|less)\b/i, /…\s*see more$/i, /^see more$/i, /^\d+\s+endorsements?$/i, /^endorsed by\b/i,
  /^(?:message|connect|follow|more|following|pending|open to|add profile section|enhance profile|resources)$/i,
  /^\d[\d,]*\+?\s+(?:followers|connections|mutual connections?)$/i, /^contact info$/i, /^(?:he|she|they)\/(?:him|her|them)$/i,
  /^·\s*(?:1st|2nd|3rd\+?)$/i, /^(?:1st|2nd|3rd)\s*degree connection$/i, /logo$/i, /^page \d+ of \d+$/i,
  /^-- \d+ of \d+ --$/, /^report this profile$/i, /^endorse$/i, /^(?:\d+\s+)?(?:likes?|comments?|reposts?)$/i,
  /^view .* (?:profile|certificate|credential)$/i, /^show credential$/i, /^(?:company|school) logo$/i,
  /^(?:passed|top \d+%) .*linkedin skill assessment/i, /^verified$/i, /^status is (?:online|offline)$/i,
];
const isNoise = (s: string) => NOISE.some((r) => r.test(s.trim()));

// ------------------------------------------------------- dates

function findRange(line: string): { start?: string; end?: string; current: boolean; match: string } | null {
  const m = line.match(RANGE_RE);
  if (m) {
    const end = m[2];
    const current = new RegExp(`^${NOW}$`, "i").test(end.trim());
    return { start: clean(m[1]), end: current ? "Present" : clean(end), current, match: m[0] };
  }
  const s = line.match(SINCE_RE);
  if (s) return { start: clean(s[1]), end: "Present", current: true, match: s[0] };
  return null;
}

// ------------------------------------------------------- splitting

type Section = { key: SectionKey; title: string; lines: string[] };

function preprocess(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/ /g, " ")
    .replace(/\t/g, "  ")
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .map((l) => l.replace(/^\s+/, (m) => (m.length > 0 ? "" : m)))
    .filter((l) => !isNoise(l))
    .map((l) => (l.trim().length === 0 ? "" : l))
    .filter((l, i, arr) => l !== "" || (i > 0 && arr[i - 1] !== ""));
}

function splitSections(lines: string[]): { header: string[]; sections: Section[] } {
  const header: string[] = [];
  const sections: Section[] = [];
  let current: Section | null = null;
  for (const line of lines) {
    if (line === "") {
      if (current) current.lines.push("");
      continue;
    }
    const key = headingOf(line);
    if (key) {
      // LinkedIn pastes repeat the heading ("Experience\nExperience"); merge.
      if (current && current.key === key && current.lines.length === 0) continue;
      current = { key, title: clean(line.replace(/[:：]$/, "")), lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    } else {
      header.push(line);
    }
  }
  return { header, sections };
}

/** Join wrapped lines: a non-bullet line continuing a bullet/sentence gets appended to it. */
function joinWrapped(lines: string[]): string[] {
  const out: string[] = [];
  let blank = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (line === "") {
      blank = true;
      continue;
    }
    const prev = out[out.length - 1];
    const titleLike = line.length <= 50 && /^[A-Z0-9]/.test(line) && !endsSentence(line);
    const continues =
      !blank &&
      prev !== undefined &&
      !isBullet(line) &&
      isBullet(prev) &&
      !endsSentence(prev) &&
      (/^[a-z(&,]/.test(line) || (prev.length > 70 && !titleLike)) &&
      !findRange(line);
    if (continues) out[out.length - 1] = `${prev} ${line}`;
    else out.push(line);
    blank = false;
  }
  return out;
}

// ------------------------------------------------------- header / contact

function looksLikeName(s: string): boolean {
  const t = s.trim();
  if (t.length < 3 || t.length > 50) return false;
  if (/[@\d/\\:|]|https?|www\.|\.com/i.test(t)) return false;
  if (headingOf(t)) return false;
  const words = t.split(/\s+/);
  if (words.length < 1 || words.length > 5) return false;
  if (ROLE_WORDS.test(t) || INSTITUTION_WORDS.test(t)) return false;
  return words.every((w) => /^[A-Z][A-Za-z'’.-]*$|^[A-Z]+$|^(?:de|da|van|von|bin|al|del|la|le)$/.test(w));
}

const LOCATION_RE = /^[A-Z][A-Za-z .'’-]+,\s*[A-Z][A-Za-z .'’-]+(?:,\s*[A-Z][A-Za-z .'’-]+)?$/;

function parseContact(text: string, headerLines: string[], allLines: string[]) {
  const email = text.match(EMAIL_RE)?.[0];
  const noEmails = text.replace(new RegExp(EMAIL_RE.source, "g"), " ");
  const urls = [...noEmails.matchAll(URL_RE)].map((m) => m[0].replace(/[.,]$/, ""));
  const social: ProfileContent["social"] = {};
  for (const u of urls) {
    const lower = u.toLowerCase();
    const full = /^https?:\/\//i.test(u) ? u : `https://${u.replace(/^www\./i, "www.")}`;
    if (!social.linkedin && /linkedin\.com\/in\/[\w%-]+/i.test(lower)) social.linkedin = full.replace(/\s*\(linkedin\)$/i, "");
    else if (!social.github && /github\.com\/[\w-]+/i.test(lower) && !/github\.com\/[\w-]+\/[\w.-]+/i.test(lower)) social.github = full;
    else if (!social.twitter && /(?:twitter|x)\.com\/\w+/i.test(lower)) social.twitter = full;
  }
  if (!social.github) {
    const repo = text.match(/github\.com\/([\w-]+)/i);
    if (repo) social.github = `https://github.com/${repo[1]}`;
  }
  // A personal website: a URL near the top that isn't a known social/email domain.
  const headText = headerLines.join(" ").replace(new RegExp(EMAIL_RE.source, "g"), " ");
  const site = [...headText.matchAll(URL_RE)]
    .map((m) => m[0])
    .find((u) => !/linkedin|github|twitter|x\.com|gmail|yahoo|outlook|hotmail|@/i.test(u) && !EMAIL_RE.test(u) && /\.[a-z]{2,}/i.test(u) && !/^\d/.test(u));
  if (site) social.website = /^https?:\/\//i.test(site) ? site : `https://${site}`;

  // Phone: only from the header/contact area, never from a bullet (avoids "increased revenue 2,000,000").
  let phone: string | undefined;
  for (const l of headerLines) {
    const m = l.replace(EMAIL_RE, " ").replace(URL_RE, " ").match(PHONE_RE);
    if (m && m[0].replace(/\D/g, "").length >= 8 && m[0].replace(/\D/g, "").length <= 15) {
      phone = m[0].trim();
      break;
    }
  }

  // Location: "City, State" / "City, Country" in the header, possibly between separators.
  const isPlace = (p: string) =>
    LOCATION_RE.test(p) && !EMAIL_RE.test(p) && p.length <= 60 && !ROLE_WORDS.test(p) && !INSTITUTION_WORDS.test(p) && findSkills(p).length === 0;
  let location = headerLines.map(clean).find(isPlace);
  if (!location) {
    for (const l of headerLines) {
      location = l.split(/\s*[|•·]\s*|\s{2,}/).map(clean).find(isPlace);
      if (location) break;
    }
  }

  // Name: score name-like lines; boost ones matching the email or LinkedIn handle.
  const handle = `${email?.split("@")[0] ?? ""} ${social.linkedin?.split("/in/")[1] ?? ""}`.toLowerCase().replace(/[^a-z]/g, " ");
  let best: { line: string; score: number; index: number } | null = null;
  const pool = allLines.slice(0, 60);
  pool.forEach((l, i) => {
    const t = clean(l);
    if (!looksLikeName(t)) return;
    let score = 10 - Math.min(i, 9) * (headerLines.includes(l) ? 0.5 : 1);
    if (headerLines.includes(l)) score += 5;
    const parts = t.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
    if (parts.some((w) => handle.includes(w))) score += 8;
    if (t.split(/\s+/).length >= 2) score += 3;
    if (!best || score > best.score) best = { line: t, score, index: i };
  });
  const nameHit = best as { line: string; score: number; index: number } | null;
  const rawName = nameHit && nameHit.score >= 10 ? nameHit.line : "";
  const fullName = rawName === rawName.toUpperCase()
    ? rawName.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, a, b) => a + b.toUpperCase())
    : rawName;

  // Headline: the line right after the name, if it reads like a title.
  let headline: string | undefined;
  if (nameHit && fullName) {
    for (const l of pool.slice(nameHit.index + 1, nameHit.index + 4)) {
      const t = clean(l);
      if (!t || EMAIL_RE.test(t) || PHONE_RE.test(t) && /\d{6,}/.test(t.replace(/\D/g, "")) || URL_RE.test(t) || LOCATION_RE.test(t) || headingOf(t)) {
        URL_RE.lastIndex = 0;
        continue;
      }
      URL_RE.lastIndex = 0;
      if (t.length >= 4 && t.length <= 140 && !isBullet(l)) headline = t;
      break;
    }
  }

  return { fullName, headline, email, phone, location, social };
}

// ------------------------------------------------------- experience

function classifyParts(parts: string[]) {
  let role = "";
  let company = "";
  let employmentType: string | undefined;
  const leftovers: string[] = [];
  for (const raw of parts) {
    let p = clean(raw.replace(DURATION_TAIL, ""));
    if (!p || DURATION_RE.test(p)) continue;
    const et = p.match(EMPLOYMENT_TYPES);
    if (et && p.replace(EMPLOYMENT_TYPES, "").replace(/[·•|,\s-]/g, "").length === 0) {
      employmentType = clean(et[0]);
      continue;
    }
    if (WORK_MODE.test(p) || (LOCATION_RE.test(p) && !COMPANY_WORDS.test(p) && !ROLE_WORDS.test(p))) continue;
    if (/^(?:remote|hybrid|on-?site)\b/i.test(p)) continue;
    p = p.replace(/\s*[·•]\s*(?:full[- ]time|part[- ]time|internship|contract|freelance|self[- ]employed)\s*$/i, (m) => {
      employmentType = clean(m.replace(/[·•]/, ""));
      return "";
    });
    leftovers.push(clean(p));
  }
  for (const p of leftovers) {
    if (!role && ROLE_WORDS.test(p) && !COMPANY_WORDS.test(p)) role = p;
    else if (!company && (COMPANY_WORDS.test(p) || !ROLE_WORDS.test(p))) company = p;
  }
  const rest = leftovers.filter((p) => p !== role && p !== company);
  if (!role && rest.length) role = rest.shift()!;
  if (!company && rest.length) company = rest.shift()!;
  return { role, company, employmentType };
}

function splitHeaderLine(line: string): string[] {
  const at = line.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
  if (at && ROLE_WORDS.test(at[1])) return [at[1], at[2]];
  return line.split(/\s+[|—–]\s+|\s+-\s+|\s*[·•]\s*|\s{3,}|,\s+(?=[A-Z])(?![A-Z][a-z]+$)/).filter((p) => p.trim());
}

function parseExperience(lines: string[]): Experience[] {
  const L = joinWrapped(lines);
  const anchors: number[] = [];
  L.forEach((l, i) => {
    if (!isBullet(l) && findRange(l)) anchors.push(i);
  });
  if (anchors.length === 0) return [];

  const entries: Experience[] = [];
  let groupCompany = "";
  const headerStarts: number[] = [];

  // Header lines for each anchor: up to 3 short non-bullet lines just before it.
  const headers = anchors.map((a, k) => {
    const floor = k === 0 ? 0 : anchors[k - 1] + 1;
    const head: number[] = [];
    for (let j = a - 1; j >= floor && head.length < 3; j--) {
      const l = L[j];
      if (isBullet(l) || l.length > 90 || (endsSentence(l) && !/\b(?:inc|ltd|co|corp)\.$/i.test(l))) break;
      head.unshift(j);
    }
    // Lines right after the previous anchor are that job's location/type, not this job's header.
    if (k > 0) {
      while (head.length && head[0] <= anchors[k - 1] + 1 && isMetaLine(L[head[0]])) head.shift();
    }
    return head;
  });

  anchors.forEach((a, k) => {
    const headIdx = headers[k];
    headerStarts.push(headIdx.length ? headIdx[0] : a);
  });

  anchors.forEach((a, k) => {
    const range = findRange(L[a])!;
    const headIdx = headers[k];
    const parts: string[] = [];
    let durationSeen = false;
    for (const j of headIdx) {
      if (DURATION_RE.test(clean(L[j]))) {
        durationSeen = true;
        continue;
      }
      parts.push(...splitHeaderLine(L[j]));
    }
    const anchorRest = clean(L[a].replace(range.match, "").replace(/\([^)]*\)/g, "").replace(DURATION_TAIL, ""));
    if (anchorRest) parts.push(...splitHeaderLine(anchorRest));

    // LinkedIn groups several roles under one company: "Company / 5 yrs / Role / dates".
    if (durationSeen && headIdx.length >= 2) {
      const firstNonDuration = headIdx.find((j) => !DURATION_RE.test(clean(L[j])));
      if (firstNonDuration !== undefined) groupCompany = clean(L[firstNonDuration]);
    }

    const { role, company, employmentType } = classifyParts(parts);
    let finalCompany = company;
    let finalRole = role;
    if (durationSeen && groupCompany) {
      finalCompany = groupCompany;
      finalRole = parts.map(clean).find((p) => p !== groupCompany && !EMPLOYMENT_TYPES.test(p)) ?? role;
    } else if (!company && groupCompany && k > 0) {
      finalCompany = groupCompany;
    } else if (company) {
      groupCompany = "";
    }

    // Body: from after the anchor (skipping its location/type line) to the next header.
    let start = a + 1;
    let type = employmentType;
    while (start < L.length && start < a + 3 && isMetaLine(L[start]) && !findRange(L[start])) {
      const et = L[start].match(EMPLOYMENT_TYPES);
      if (et && !type) type = clean(et[0]);
      start++;
    }
    const end = k + 1 < anchors.length ? headerStarts[k + 1] : L.length;
    const body = L.slice(start, end).filter((l) => !/^skills:/i.test(l.trim()));

    const achievements = body.filter(isBullet).map(stripBullet).filter(Boolean);
    const description = body.filter((l) => !isBullet(l)).map((l) => l.trim()).join(" ").trim();

    if (!finalRole && !finalCompany) return;
    entries.push({
      id: nextId(),
      role: finalRole,
      company: finalCompany,
      employmentType: type ? type.replace(/^./, (c) => c.toUpperCase()) : undefined,
      startDate: range.start,
      endDate: range.current ? undefined : range.end,
      current: range.current,
      description: description || undefined,
      achievements: achievements.length ? achievements : undefined,
    });
  });
  return entries;
}

function isMetaLine(l: string): boolean {
  const t = clean(l.replace(DURATION_TAIL, ""));
  if (!t) return true;
  if (DURATION_RE.test(t)) return true;
  if (t.length > 60 || isBullet(l)) return false;
  const parts = t.split(/\s*[·•|]\s*/).map(clean).filter(Boolean);
  return parts.every((p) => LOCATION_RE.test(p) || WORK_MODE.test(p) || EMPLOYMENT_TYPES.test(p) && p.split(/\s+/).length <= 2 || /^[A-Z][a-z]+(?: [A-Z][a-z]+)?$/.test(p) && parts.length > 1);
}

// ------------------------------------------------------- education

function parseEducation(lines: string[]): Education[] {
  const L = joinWrapped(lines);
  const out: Education[] = [];
  let cur: Education | null = null;
  const extras: string[] = [];

  const flush = () => {
    if (cur && (cur.institution || cur.degree)) {
      if (extras.length) cur.achievements = extras.join(" · ");
      out.push(cur);
    }
    cur = null;
    extras.length = 0;
  };

  for (const raw of L) {
    const line = stripBullet(raw);
    const range = findRange(line);
    const years = line.match(YEAR_RE) ?? [];
    let rest = line;
    let start: string | undefined;
    let end: string | undefined;
    if (range) {
      start = range.start;
      end = range.end;
      rest = line.replace(range.match, "");
    } else if (years.length && (DEGREE_RE.test(line) || INSTITUTION_WORDS.test(line) || clean(line.replace(YEAR_RE, "")).length < 4)) {
      end = years[years.length - 1];
      if (years.length > 1) start = years[0];
      rest = line.replace(YEAR_RE, "");
    }
    rest = clean(rest.replace(/\(\s*[-–]?\s*\)/g, "").replace(/[()]/g, " "));

    const pieces = rest.split(/\s+[|—–]\s+|\s+-\s+(?=[A-Z])|\s*·\s*|\s{3,}/).map(clean).filter(Boolean);
    const inst = pieces.find((p) => INSTITUTION_WORDS.test(p) && !DEGREE_RE.test(p.replace(INSTITUTION_WORDS, "")));
    const degree = pieces.filter((p) => p !== inst && DEGREE_RE.test(p)).join(", ");
    const score = line.match(SCORE_RE)?.[0];

    if (inst && cur && (cur as Education).institution) flush();
    if (!cur && (inst || degree)) cur = { id: nextId(), institution: "", degree: "" };
    if (!cur) continue;
    const c: Education = cur;
    if (inst) c.institution = inst;
    if (degree && !c.degree) c.degree = degree;
    else if (!inst && !degree && !score && pieces.length && !c.institution && !range && !years.length) c.institution = pieces[0];
    if (start && !c.startDate) c.startDate = start;
    if (end && !c.endDate) c.endDate = end;
    if (score) extras.push(clean(score));
    else if (!inst && !degree && !range && !years.length && isBullet(raw)) extras.push(clean(line));
    // A field of study on its own line after the degree ("Computer Science").
    if (!inst && !degree && !score && !range && !years.length && c.degree && !isBullet(raw) && line.length < 60 && pieces.length === 1 && c.institution) {
      if (!c.degree.includes(pieces[0])) c.degree = `${c.degree}, ${pieces[0]}`;
    }
  }
  flush();
  return out;
}

// ------------------------------------------------------- skills

function parseSkills(lines: string[]): SkillGroup[] {
  const groups = new Map<string, string[]>();
  const add = (cat: string, item: string) => {
    const list = groups.get(cat) ?? [];
    if (!list.some((s) => s.toLowerCase() === item.toLowerCase())) list.push(item);
    groups.set(cat, list);
  };
  for (const raw of lines) {
    const line = stripBullet(raw);
    const labelled = line.match(/^([A-Za-z][A-Za-z &/+-]{1,40})\s*[:：]\s*(.+)$/);
    const category = labelled ? clean(labelled[1]) : null;
    const body = labelled ? labelled[2] : line;
    const items = body.split(/\s*[,;|•·/]\s*|\s{3,}|\s+-\s+/).map(clean).filter((s) => s.length > 0 && s.length <= 40);
    // A prose sentence in a skills section ("Proficient in X and Y."): mine it with the dictionary instead.
    if (!labelled && items.length === 1 && items[0].split(/\s+/).length > 5) {
      for (const e of findSkills(line, { inSkillsSection: true })) add(e.category, e.name);
      continue;
    }
    for (const item of items) {
      if (/^(?:and|etc\.?|others?)$/i.test(item)) continue;
      const lex = lookupSkill(item) ?? lookupSkill(item.replace(/\s*\(.*\)\s*$/, "")) ?? lookupSkill(item.match(/\(([^)]+)\)/)?.[1] ?? "");
      add(category ?? lex?.category ?? "Skills", lex && !category ? lex.name : item);
    }
  }
  return [...groups.entries()].map(([category, skills]) => ({ id: nextId(), category, skills }));
}

// ------------------------------------------------------- projects

function parseProjects(lines: string[]): Project[] {
  const L = joinWrapped(lines);
  const out: Project[] = [];
  let cur: { title: string; body: string[]; header: string } | null = null;
  const flush = () => {
    if (!cur) return;
    const blockText = [cur.header, ...cur.body].join("\n");
    const links = [...blockText.matchAll(URL_RE)].map((m) => m[0]);
    URL_RE.lastIndex = 0;
    const gh = links.find((u) => /github\.com\/[\w-]+\/[\w.-]+/i.test(u));
    const demo = links.find((u) => u !== gh && !/github\.com/i.test(u) && /\.[a-z]{2,}/i.test(u) && !EMAIL_RE.test(u));
    const bullets = cur.body.filter(isBullet).map(stripBullet);
    const prose = cur.body.filter((l) => !isBullet(l) && !/^(?:tech(?:nologies| stack)?|tools|built with|stack)\s*[:：]/i.test(l)).join(" ");
    const description = [prose, ...bullets].filter(Boolean).join("\n").trim();
    const technologies = findSkills(blockText, { inSkillsSection: /(?:tech(?:nologies| stack)?|tools|built with|stack)\s*[:：]/i.test(blockText) }).map((e) => e.name);
    out.push({
      id: nextId(),
      title: cur.title,
      description: description || undefined,
      technologies: technologies.length ? technologies : undefined,
      githubUrl: gh ? (/^https?:/i.test(gh) ? gh : `https://${gh}`) : undefined,
      demoUrl: demo ? (/^https?:/i.test(demo) ? demo : `https://${demo}`) : undefined,
    });
    cur = null;
  };
  L.forEach((line, i) => {
    const next = L[i + 1];
    const isTitle =
      !isBullet(line) &&
      line.length <= 100 &&
      !endsSentence(line) &&
      !/^(?:tech(?:nologies| stack)?|tools|built with|stack)\s*[:：]/i.test(line) &&
      (cur === null || cur.body.length > 0) &&
      (next === undefined || isBullet(next) || next.length > line.length || findRange(next) !== null || /^(?:tech|tools|built|stack)/i.test(next));
    if (isTitle) {
      flush();
      const r = findRange(line);
      const head = r ? line.replace(r.match, "") : line;
      const title = clean(head.split(/\s+[|—–]\s+|\s+-\s+|\s*[:：]\s+|\s*\(/)[0].replace(URL_RE, ""));
      URL_RE.lastIndex = 0;
      cur = { title: title || clean(head), body: [], header: line };
    } else if (cur) {
      cur.body.push(line);
    } else {
      cur = { title: clean(stripBullet(line)).slice(0, 80), body: [], header: line };
    }
  });
  flush();
  return out.filter((p) => p.title);
}

// ------------------------------------------------------- simple lists

function parseListItems(lines: string[]): { title: string; date?: string; description?: string; link?: string }[] {
  const L = joinWrapped(lines);
  const out: { title: string; date?: string; description?: string; link?: string }[] = [];
  for (const raw of L) {
    const line = stripBullet(raw);
    if (!line) continue;
    // LinkedIn certifications: "Issuer", "Issued Jan 2023", "Credential ID ..." lines follow the title.
    const issued = line.match(/^issued\s+(.+?)(?:\s*·.*)?$/i);
    if (issued && out.length) {
      out[out.length - 1].date ??= clean(issued[1]);
      continue;
    }
    if (/^credential id\b/i.test(line)) continue;
    const prev = out[out.length - 1];
    if (prev && !isBullet(raw) && line.length < 60 && !prev.description && !YEAR_RE.test(line) && /^[A-Z]/.test(line) && L.length > 2 && !isBullet(L[0])) {
      YEAR_RE.lastIndex = 0;
      prev.description = line;
      continue;
    }
    YEAR_RE.lastIndex = 0;
    const years = line.match(YEAR_RE);
    const link = line.match(URL_RE)?.[0];
    URL_RE.lastIndex = 0;
    let title = line;
    let description: string | undefined;
    const split = line.match(/^(.{3,90}?)\s*(?:[:–—]|\s-\s)\s+(.{25,})$/);
    if (split) {
      title = split[1];
      description = split[2];
    }
    out.push({ title: clean(title), date: years?.[years.length - 1], description: description ? clean(description) : undefined, link });
  }
  return out;
}

// ------------------------------------------------------- main

export type HeuristicResult = Partial<ProfileContent>;

export function heuristicExtract(text: string): HeuristicResult {
  const all = preprocess(text);
  const { header, sections } = splitSections(all);
  const byKey = (k: SectionKey) => sections.filter((s) => s.key === k);
  const linesOf = (k: SectionKey) => byKey(k).flatMap((s) => s.lines);

  // LinkedIn's PDF puts Contact/Top Skills in a left column before the name.
  const contactArea = [...header, ...linesOf("contact")];
  const contact = parseContact(text, contactArea.length ? contactArea : all.slice(0, 8), all);

  const summaryLines = linesOf("summary").filter((l) => l.trim() !== contact.fullName && l.trim() !== contact.headline);
  const summary = joinWrapped(summaryLines).map((l) => l.trim()).join("\n").replace(/\n(?=[a-z])/g, " ").trim();

  const experience = parseExperience(linesOf("experience"));
  const education = parseEducation(linesOf("education"));

  const skillSectionLines = linesOf("skills");
  const skills = parseSkills(skillSectionLines);
  // Add dictionary skills mentioned anywhere else (bullets, summary, projects).
  const known = new Set(skills.flatMap((g) => g.skills.map((s) => s.toLowerCase())));
  const extra = new Map<string, string[]>();
  for (const e of findSkills(text)) {
    if (known.has(e.name.toLowerCase())) continue;
    known.add(e.name.toLowerCase());
    const existing = skills.find((g) => g.category === e.category);
    if (existing) existing.skills.push(e.name);
    else extra.set(e.category, [...(extra.get(e.category) ?? []), e.name]);
  }
  for (const [category, list] of extra) skills.push({ id: nextId(), category, skills: list });

  const languageLines = linesOf("languages");
  if (languageLines.length) {
    const langs = languageLines
      .flatMap((l) => stripBullet(l).split(/\s*[,;|•·]\s*/))
      .map((s) => clean(s.replace(/\(.*?\)/g, "")))
      .filter((s) => s && s.length < 30 && !/proficiency|native|fluent|professional|elementary|limited|working/i.test(s));
    if (langs.length) skills.push({ id: nextId(), category: "Languages", skills: [...new Set(langs)] });
  }

  const projects = parseProjects(linesOf("projects"));

  const achievements: Achievement[] = [
    ...parseListItems(linesOf("achievements")),
    ...parseListItems(linesOf("certifications")).map((c) => ({ ...c, title: c.title })),
  ].map((a) => ({ id: nextId(), title: a.title, description: a.description, date: a.date }));

  const publications: Publication[] = parseListItems(linesOf("publications")).map((p) => ({
    id: nextId(),
    title: p.title,
    summary: p.description,
    date: p.date,
    link: p.link ? (/^https?:/i.test(p.link) ? p.link : `https://${p.link}`) : undefined,
  }));

  const customSections: CustomSection[] = byKey("custom")
    .filter((s) => s.lines.length)
    .map((s) => ({ id: nextId(), title: s.title.replace(/^./, (c) => c.toUpperCase()), body: joinWrapped(s.lines).map(stripBullet).join("\n") }));

  return {
    fullName: contact.fullName,
    headline: contact.headline,
    summary: summary || undefined,
    email: contact.email,
    phone: contact.phone,
    location: contact.location,
    social: contact.social,
    experience,
    projects,
    skills: skills.filter((g) => g.skills.length),
    education,
    publications,
    achievements,
    customSections,
  };
}
