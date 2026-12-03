import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
}

async function requireOwnedPortfolio(id: string, userId: string) {
  const portfolio = await prisma.portfolio.findUnique({ where: { id } });
  if (!portfolio || portfolio.userId !== userId) return null;
  return portfolio;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const portfolio = await requireOwnedPortfolio(id, (session.user as { id: string }).id);
  if (!portfolio) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ portfolio });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const existing = await requireOwnedPortfolio(id, (session.user as { id: string }).id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};

  if (typeof body.title === "string") data.title = body.title;
  if (typeof body.themeId === "string") data.themeId = body.themeId;
  if (body.content !== undefined) data.content = JSON.stringify(body.content);
  if (body.designSettings !== undefined)
    data.designSettings = JSON.stringify(body.designSettings);
  if (typeof body.customDomain === "string") {
    const normalized = normalizeDomain(body.customDomain);
    data.customDomain = normalized ? normalized : null;
  }

  let portfolio;
  try {
    portfolio = await prisma.portfolio.update({ where: { id }, data });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "That domain is already connected to another portfolio." },
        { status: 409 }
      );
    }
    throw err;
  }

  // Keep a lightweight version history (last snapshot per save).
  await prisma.portfolioVersion.create({
    data: {
      portfolioId: id,
      contentSnapshot: portfolio.content,
      designSnapshot: portfolio.designSettings,
    },
  });

  return NextResponse.json({ portfolio });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const existing = await requireOwnedPortfolio(id, (session.user as { id: string }).id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.portfolio.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
