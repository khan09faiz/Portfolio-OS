import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { editableFields } from "@/lib/portfolio-input";

/**
 * POST { action: "publish", title?, content?, designSettings? }
 *   Saves the given editor state (if any) and makes it the version visitors
 *   see, in one write — so a pending autosave can't make us publish something
 *   older than what's on the owner's screen.
 * POST { action: "unpublish" }
 *   Takes the public page down and discards the live snapshot.
 */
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

  if (body?.action === "unpublish") {
    const updated = await prisma.portfolio.update({
      where: { id },
      data: { status: "draft", publishedContent: null, publishedDesign: null },
    });
    return NextResponse.json({ portfolio: updated });
  }

  const fields = editableFields(body ?? {});
  if (!fields.ok) return NextResponse.json({ error: fields.error }, { status: 413 });
  const content = fields.data.content ?? portfolio.content;
  const designSettings = fields.data.designSettings ?? portfolio.designSettings;

  const [updated] = await prisma.$transaction([
    prisma.portfolio.update({
      where: { id },
      data: {
        ...fields.data,
        status: "published",
        publishedAt: new Date(),
        publishedContent: content,
        publishedDesign: designSettings,
      },
    }),
    prisma.portfolioVersion.create({
      data: { portfolioId: id, contentSnapshot: content, designSnapshot: designSettings, kind: "publish" },
    }),
  ]);

  return NextResponse.json({ portfolio: updated });
}
