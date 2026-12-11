import { prisma } from "@/lib/prisma";

/**
 * Moderators are listed by email in ADMIN_EMAILS (comma-separated). The
 * account must also have a verified email: otherwise anyone could sign up
 * with a listed address before its owner does and become an admin.
 */
const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export async function isAdmin(userId: string | null | undefined): Promise<boolean> {
  if (!userId || ADMIN_EMAILS.size === 0) return false;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerifiedAt: true } });
  return Boolean(user?.emailVerifiedAt && ADMIN_EMAILS.has(user.email.toLowerCase()));
}
