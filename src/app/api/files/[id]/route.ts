import { NextResponse } from "next/server";
import { unlink } from "fs/promises";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const file = await prisma.uploadedFile.findUnique({ where: { id } });
  if (!file || file.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await unlink(file.storagePath).catch(() => {});
  await prisma.uploadedFile.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
