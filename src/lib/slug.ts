import { prisma } from "@/lib/prisma";

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function uniqueSlug(base: string): Promise<string> {
  const root = slugify(base) || "portfolio";
  let candidate = root;
  let suffix = 1;
  while (await prisma.portfolio.findUnique({ where: { slug: candidate } })) {
    suffix += 1;
    candidate = `${root}-${suffix}`;
  }
  return candidate;
}

const RESERVED_SLUGS = new Set([
  "admin", "api", "app", "dashboard", "login", "settings", "signup", "u", "www", "sites", "demo",
  "help", "support", "about", "terms", "privacy", "security", "billing", "status", "official",
]);

/** Rules for a site address (/u/<slug>). Returns an error message, or null if it's fine. */
export function validateSlug(slug: string): string | null {
  if (!/^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/.test(slug)) {
    return "Use 3–60 lowercase letters, numbers or hyphens (not at the start or end).";
  }
  if (RESERVED_SLUGS.has(slug)) return "That address is reserved. Try another.";
  return null;
}

export const MAX_PORTFOLIOS_PER_USER = 10;

/** Error message if the user can't create another portfolio, else null. */
export async function portfolioLimitError(userId: string): Promise<string | null> {
  const count = await prisma.portfolio.count({ where: { userId } });
  return count >= MAX_PORTFOLIOS_PER_USER
    ? `You can have up to ${MAX_PORTFOLIOS_PER_USER} portfolios. Delete one to make another.`
    : null;
}
