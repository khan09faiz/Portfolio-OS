import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const userId = (session.user as { id: string }).id;

  const portfolio = await prisma.portfolio.findUnique({ where: { id } });
  if (!portfolio || portfolio.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body?.action === "unpublish" ? "unpublish" : "publish";

  const updated = await prisma.portfolio.update({
    where: { id },
    data:
      action === "publish"
        ? { status: "published", publishedAt: new Date() }
        : { status: "draft" },
  });

  if (action === "publish") {
    await prisma.portfolioVersion.create({
      data: {
        portfolioId: id,
        contentSnapshot: updated.content,
        designSnapshot: updated.designSettings,
      },
    });
  }

  return NextResponse.json({ portfolio: updated });
}
