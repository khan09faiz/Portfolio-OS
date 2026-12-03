import { NextResponse } from "next/server";
import { unlink } from "fs/promises";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  currentPassword: z.string().max(200).optional(),
  newPassword: z.string().min(8).max(200).optional(),
});

export async function PATCH(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check your input — new passwords need at least 8 characters." },
      { status: 400 }
    );
  }
  const { name, currentPassword, newPassword } = parsed.data;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data: { name?: string; passwordHash?: string } = {};
  if (name) data.name = name;

  if (newPassword) {
    // Accounts created with Google have no password yet and may set one directly.
    if (user.passwordHash) {
      const valid = currentPassword && (await bcrypt.compare(currentPassword, user.passwordHash));
      if (!valid) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
      }
    }
    data.passwordHash = await bcrypt.hash(newPassword, 10);
  }

  await prisma.user.update({ where: { id: userId }, data });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { uploadedFiles: true },
  });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (typeof body?.confirmEmail !== "string" || body.confirmEmail.trim() !== user.email) {
    return NextResponse.json(
      { error: "Type your account email exactly to confirm." },
      { status: 400 }
    );
  }

  // Remove stored resumes from disk; database rows cascade with the user.
  await Promise.all(user.uploadedFiles.map((f) => unlink(f.storagePath).catch(() => {})));
  await prisma.user.delete({ where: { id: userId } });

  return NextResponse.json({ ok: true });
}
