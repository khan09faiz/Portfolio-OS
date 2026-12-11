import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { THEMES } from "@/lib/themes";
import { FONT_OPTIONS } from "@/lib/font-options";
import { DEFAULT_SECTION_ORDER, type DesignSettings, type SectionId } from "@/lib/types";

export const MAX_DESIGNS_PER_USER = 10;
/** Reports from this many different people hide a design until it's reviewed. */
export const HIDE_AFTER_REPORTS = 3;

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * The only shape a shared design can take. Everything is checked against
 * fixed lists, so nothing a seller sends can become code on a buyer's site.
 */
export function sanitizeDesign(raw: unknown): DesignSettings | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  const theme = THEMES.find((t) => t.id === d.themeId);
  if (!theme) return null;
  const sections = (v: unknown) =>
    Array.isArray(v) ? (v.filter((s, i, a) => DEFAULT_SECTION_ORDER.includes(s as SectionId) && a.indexOf(s) === i) as SectionId[]) : [];
  const order = sections(d.sectionOrder);
  for (const s of DEFAULT_SECTION_ORDER) if (!order.includes(s)) order.push(s);
  return {
    themeId: theme.id,
    mode: d.mode === "dark" ? "dark" : "light",
    accentColor: typeof d.accentColor === "string" && HEX.test(d.accentColor) ? d.accentColor.toLowerCase() : theme.defaultAccent,
    backgroundColor: typeof d.backgroundColor === "string" && HEX.test(d.backgroundColor) ? d.backgroundColor.toLowerCase() : undefined,
    fontFamily: FONT_OPTIONS.some((f) => f.name === d.fontFamily) ? (d.fontFamily as string) : theme.fontFamily,
    // Hero always leads.
    sectionOrder: ["hero", ...order.filter((s) => s !== "hero")],
    hiddenSections: sections(d.hiddenSections).filter((s) => s !== "hero"),
  };
}

export function parseDesign(json: string): DesignSettings {
  return sanitizeDesign(JSON.parse(json)) ?? sanitizeDesign({ themeId: "minimal" })!;
}

/** Plain text, one line, no links: names, descriptions and tags. */
export function cleanText(v: unknown, max: number): string {
  return String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function hasLink(text: string): boolean {
  return /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|xyz|ru|in|co)\b)/i.test(text);
}

export function cleanTags(v: unknown): string[] {
  return [...new Set(String(v ?? "").toLowerCase().split(/[,#]/).map((t) => t.replace(/[^a-z0-9 -]/g, "").trim()).filter((t) => t.length >= 2 && t.length <= 20))].slice(0, 5);
}

export async function uniqueDesignSlug(name: string): Promise<string> {
  const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "design";
  for (let i = 0; i < 20; i++) {
    const slug = i === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    if (!(await prisma.communityDesign.findUnique({ where: { slug }, select: { id: true } }))) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export const SORTS = [
  { id: "popular", label: "Most used" },
  { id: "top", label: "Top rated" },
  { id: "new", label: "Newest" },
] as const;
export type SortId = (typeof SORTS)[number]["id"];

export async function listDesigns({ q, theme, sort = "popular", take = 48 }: { q?: string; theme?: string; sort?: string; take?: number }) {
  const where: Prisma.CommunityDesignWhereInput = { status: "published" };
  if (theme && THEMES.some((t) => t.id === theme)) where.themeId = theme;
  const words = cleanText(q, 60).toLowerCase().split(" ").filter(Boolean);
  if (words.length) {
    where.AND = words.map((w) => ({ OR: [{ name: { contains: w } }, { description: { contains: w } }, { tags: { contains: w } }] }));
  }
  const orderBy: Prisma.CommunityDesignOrderByWithRelationInput[] =
    sort === "new" ? [{ createdAt: "desc" }] : sort === "top" ? [{ ratingSum: "desc" }, { ratingCount: "asc" }, { getCount: "desc" }] : [{ getCount: "desc" }, { createdAt: "desc" }];
  const rows = await prisma.communityDesign.findMany({
    where,
    orderBy,
    take,
    include: { author: { select: { name: true } } },
  });
  // "Top rated" by average, with designs that have no ratings last.
  if (sort === "top") rows.sort((a, b) => avg(b) - avg(a) || b.ratingCount - a.ratingCount);
  return rows;
}

export function avg(d: { ratingSum: number; ratingCount: number }): number {
  return d.ratingCount ? d.ratingSum / d.ratingCount : 0;
}

export function authorName(name: string | null | undefined): string {
  const n = (name ?? "").trim();
  if (!n) return "A Portfolio OS member";
  // First name + initial: enough to credit, not enough to dox.
  const [first, ...rest] = n.split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1][0].toUpperCase()}.` : first;
}
