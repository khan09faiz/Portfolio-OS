import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const portfolio = await prisma.portfolio.findUnique({ where: { id }, select: { userId: true } });
  if (!portfolio || portfolio.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const versions = await prisma.portfolioVersion.findMany({
    where: { portfolioId: id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({
    versions: versions.map((v) => ({
      id: v.id,
      createdAt: v.createdAt.toISOString(),
      kind: v.kind,
      content: JSON.parse(v.contentSnapshot),
      design: JSON.parse(v.designSnapshot),
    })),
  });
}
