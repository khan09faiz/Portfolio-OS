import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { confirmVerificationCode, sendVerificationCode } from "@/lib/verify-email";

const MESSAGES = {
  wrong: "That code isn't right. Check the email and try again.",
  expired: "That code has expired. Send a new one.",
  too_many: "Too many wrong attempts. Send a new code.",
} as const;

/** { action: "send" } emails a code to the account's address; { action: "confirm", code } checks it. */
export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerifiedAt: true } });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.emailVerifiedAt) return NextResponse.json({ verified: true });

  const body = await req.json().catch(() => ({}));
  if (body?.action === "send") {
    const limited = rateLimit(`verify-send:${userId}`, 3, 15 * 60_000);
    if (limited) return limited;
    const sent = await sendVerificationCode(userId, user.email);
    if (!sent) return NextResponse.json({ error: "We couldn't send the email right now. Try again later." }, { status: 503 });
    return NextResponse.json({ sent: true, email: user.email });
  }

  if (body?.action === "confirm" && typeof body.code === "string" && /^\d{6}$/.test(body.code.trim())) {
    const limited = rateLimit(`verify-confirm:${userId}`, 10, 15 * 60_000);
    if (limited) return limited;
    const outcome = await confirmVerificationCode(userId, body.code);
    if (outcome === "ok") return NextResponse.json({ verified: true });
    return NextResponse.json({ error: MESSAGES[outcome] }, { status: 400 });
  }

  return NextResponse.json({ error: "Enter the 6-digit code from the email." }, { status: 400 });
}
