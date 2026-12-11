/**
 * Builds the snapshot that goes live. The editor's saved content is never
 * served directly: it is cleaned here (lengths capped, links made safe, lists
 * bounded), checked for spam patterns, and filtered by the owner's privacy
 * choices. This is also what makes the deploy endpoint useless as free
 * general-purpose hosting — only portfolio-shaped data survives.
 */
import { safeHref } from "@/lib/safe-url";
import { normalizeDesign, normalizeProfile, type DesignSettings, type ProfileContent } from "@/lib/types";

export type DeployOptions = {
  slug: string;
  contactEmail?: string;
  show: { email: boolean; phone: boolean; location: boolean };
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const str = (s: unknown, max: number): string | undefined => {
  if (typeof s !== "string") return undefined;
  const t = s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
  return t ? t.slice(0, max) : undefined;
};
const list = <T,>(v: unknown, max: number): T[] => (Array.isArray(v) ? (v.slice(0, max) as T[]) : []);
const link = (v: unknown) => {
  const s = str(v, 500);
  const href = safeHref(s);
  return href && /^https?:\/\//i.test(href) ? href : undefined;
};

export function cleanProfile(raw: Partial<ProfileContent>): ProfileContent {
  const p = normalizeProfile(raw ?? {});
  return {
    fullName: str(p.fullName, 100) ?? "",
    headline: str(p.headline, 160),
    summary: str(p.summary, 3000),
    photoUrl: link(p.photoUrl),
    email: str(p.email, 200),
    phone: str(p.phone, 40),
    location: str(p.location, 120),
    resumeUrl: link(p.resumeUrl),
    social: {
      github: link(p.social?.github),
      linkedin: link(p.social?.linkedin),
      website: link(p.social?.website),
      twitter: link(p.social?.twitter),
    },
    experience: list<ProfileContent["experience"][number]>(p.experience, 30).map((e) => ({
      id: String(e.id).slice(0, 60),
      company: str(e.company, 150) ?? "",
      role: str(e.role, 150) ?? "",
      employmentType: str(e.employmentType, 50),
      startDate: str(e.startDate, 40),
      endDate: str(e.endDate, 40),
      current: Boolean(e.current),
      description: str(e.description, 2000),
      achievements: list<string>(e.achievements, 15).map((a) => str(a, 400)).filter((a): a is string => Boolean(a)),
    })),
    projects: list<ProfileContent["projects"][number]>(p.projects, 30).map((x) => ({
      id: String(x.id).slice(0, 60),
      title: str(x.title, 150) ?? "",
      description: str(x.description, 2000),
      technologies: list<string>(x.technologies, 20).map((t) => str(t, 50)).filter((t): t is string => Boolean(t)),
      image: link(x.image),
      githubUrl: link(x.githubUrl),
      demoUrl: link(x.demoUrl),
    })),
    skills: list<ProfileContent["skills"][number]>(p.skills, 20).map((g) => ({
      id: String(g.id).slice(0, 60),
      category: str(g.category, 60) ?? "Skills",
      skills: list<string>(g.skills, 50).map((s) => str(s, 60)).filter((s): s is string => Boolean(s)),
    })),
    education: list<ProfileContent["education"][number]>(p.education, 15).map((e) => ({
      id: String(e.id).slice(0, 60),
      institution: str(e.institution, 150) ?? "",
      degree: str(e.degree, 150) ?? "",
      startDate: str(e.startDate, 40),
      endDate: str(e.endDate, 40),
      achievements: str(e.achievements, 1000),
    })),
    publications: list<ProfileContent["publications"][number]>(p.publications, 30).map((x) => ({
      id: String(x.id).slice(0, 60),
      title: str(x.title, 300) ?? "",
      authors: str(x.authors, 300),
      venue: str(x.venue, 200),
      date: str(x.date, 40),
      link: link(x.link),
      summary: str(x.summary, 1000),
    })),
    achievements: list<ProfileContent["achievements"][number]>(p.achievements, 30).map((a) => ({
      id: String(a.id).slice(0, 60),
      title: str(a.title, 300) ?? "",
      description: str(a.description, 1000),
      date: str(a.date, 40),
    })),
    customSections: list<NonNullable<ProfileContent["customSections"]>[number]>(p.customSections, 5).map((c) => ({
      id: String(c.id).slice(0, 60),
      title: str(c.title, 80) ?? "",
      body: str(c.body, 3000) ?? "",
    })),
  };
}

/** Returns a reason if the content looks like link spam rather than a portfolio. */
export function spamReason(p: ProfileContent): string | null {
  const text = JSON.stringify(p);
  const urls = text.match(/https?:\/\/[^\s"]+/g) ?? [];
  if (urls.length > 60) return "This portfolio has too many links. Remove some and try again.";
  const hosts = new Set(urls.map((u) => u.replace(/^https?:\/\/(www\.)?/, "").split(/[/?#]/)[0]));
  if (hosts.size > 25) return "This portfolio links to too many different websites. Keep the links that matter most.";
  const words = text.replace(/https?:\/\/[^\s"]+/g, "").split(/\s+/).length;
  if (urls.length > 10 && urls.length * 4 > words) return "This portfolio is mostly links. Add more about yourself.";
  return null;
}

export function buildSnapshot(
  rawContent: Partial<ProfileContent>,
  rawDesign: Partial<DesignSettings>,
  opts: DeployOptions
): { content: ProfileContent; design: DesignSettings } | { error: string } {
  const content = cleanProfile(rawContent);
  const spam = spamReason(content);
  if (spam) return { error: spam };

  const contactEmail = str(opts.contactEmail, 200);
  if (opts.show.email && contactEmail && !EMAIL_RE.test(contactEmail)) return { error: "That contact email doesn't look right." };

  // Privacy: only what the owner chose to show goes into the public snapshot.
  content.email = opts.show.email ? contactEmail || content.email : undefined;
  content.phone = opts.show.phone ? content.phone : undefined;
  content.location = opts.show.location ? content.location : undefined;

  const design = normalizeDesign(rawDesign ?? {});
  const hex = /^#[0-9a-f]{3,8}$/i;
  if (!hex.test(design.accentColor)) design.accentColor = normalizeDesign({ themeId: design.themeId }).accentColor;
  if (design.backgroundColor && !hex.test(design.backgroundColor)) design.backgroundColor = undefined;

  return { content, design };
}
