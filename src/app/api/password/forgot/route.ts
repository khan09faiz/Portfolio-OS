import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mail";
import { appUrl } from "@/lib/app-url";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  const limited = rateLimit(`forgot:${clientIp(req)}`, 5, 15 * 60_000);
  if (limited) return limited;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }

  // Same response whether or not the account exists, so emails can't be probed.
  const ok = NextResponse.json({ ok: true });

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user) return ok;

  const token = randomBytes(32).toString("base64url");
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt: new Date(Date.now() + 60 * 60_000),
    },
  });

  const link = appUrl(`/reset-password?token=${token}`);
  await sendEmail(
    user.email,
    "Reset your Portfolio OS password",
    `Someone asked to reset the password for your Portfolio OS account.\n\nReset it here (link expires in 1 hour):\n${link}\n\nIf this wasn't you, ignore this email — your password won't change.`
  );

  return ok;
}
