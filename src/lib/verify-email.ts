import { createHash, randomInt, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mail";

/**
 * Email ownership check required before deploying a site: a 6-digit code,
 * stored only as a hash, valid for 15 minutes, 5 attempts max.
 */
const hash = (code: string) => createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:${code}`).digest("hex");

export async function sendVerificationCode(userId: string, email: string): Promise<boolean> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await prisma.emailVerificationCode.deleteMany({ where: { userId } });
  await prisma.emailVerificationCode.create({
    data: { userId, codeHash: hash(code), expiresAt: new Date(Date.now() + 15 * 60_000) },
  });
  return sendEmail(
    email,
    `Your Portfolio OS code: ${code}`,
    `Your verification code is ${code}\n\nEnter it in Portfolio OS to confirm this email and put your portfolio online. It expires in 15 minutes.\n\nIf you didn't ask for this, you can ignore this email.`
  );
}

export type VerifyOutcome = "ok" | "wrong" | "expired" | "too_many";

export async function confirmVerificationCode(userId: string, code: string): Promise<VerifyOutcome> {
  const row = await prisma.emailVerificationCode.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } });
  if (!row || row.expiresAt < new Date()) return "expired";
  if (row.attempts >= 5) return "too_many";

  const a = Buffer.from(hash(code.trim()));
  const b = Buffer.from(row.codeHash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await prisma.emailVerificationCode.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
    return row.attempts + 1 >= 5 ? "too_many" : "wrong";
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.emailVerificationCode.deleteMany({ where: { userId } }),
  ]);
  return "ok";
}
