import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { portfolioLimitError, uniqueSlug } from "@/lib/slug";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const userId = (session.user as { id: string }).id;

  const original = await prisma.portfolio.findUnique({ where: { id } });
  if (!original || original.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const limit = await portfolioLimitError(userId);
  if (limit) return NextResponse.json({ error: limit }, { status: 403 });

  const slug = await uniqueSlug(`${original.title}-copy`);
  const copy = await prisma.portfolio.create({
    data: {
      userId,
      title: `${original.title} (Copy)`,
      slug,
      themeId: original.themeId,
      content: original.content,
      designSettings: original.designSettings,
      status: "draft",
    },
  });

  return NextResponse.json({ portfolio: copy });
}
