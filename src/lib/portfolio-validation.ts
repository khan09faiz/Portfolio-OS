/**
 * Pure validators for user-chosen portfolio URLs. Kept free of Prisma/Next
 * imports so they can be unit-tested and shared by routes and the editor.
 */

export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "app",
  "dashboard",
  "login",
  "settings",
  "signup",
  "u",
  "www",
]);

/** Returns an error message, or null when the slug is usable. */
export function validateSlug(slug: string): string | null {
  if (!/^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/.test(slug)) {
    return "Use 3–60 lowercase letters, numbers or hyphens (not at the start or end).";
  }
  if (RESERVED_SLUGS.has(slug)) return "That URL is reserved. Try another.";
  return null;
}

/** "https://Me.com/about" → "me.com". */
export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
}

export function isValidDomain(domain: string): boolean {
  return /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(domain);
}
