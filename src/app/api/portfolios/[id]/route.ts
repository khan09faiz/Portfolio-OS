import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const RESERVED_SLUGS = new Set(["admin", "api", "app", "dashboard", "login", "settings", "signup", "u", "www"]);

function validateSlug(slug: string): string | null {
  if (!/^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/.test(slug)) {
    return "Use 3–60 lowercase letters, numbers or hyphens (not at the start or end).";
  }
  if (RESERVED_SLUGS.has(slug)) return "That URL is reserved. Try another.";
  return null;
}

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

  if (typeof body.title === "string") data.title = body.title.slice(0, 120);
  if (typeof body.themeId === "string") data.themeId = body.themeId;
  if (body.content !== undefined) data.content = JSON.stringify(body.content);
  if (body.designSettings !== undefined)
    data.designSettings = JSON.stringify(body.designSettings);
  if (typeof data.content === "string" && data.content.length > 500_000) {
    return NextResponse.json({ error: "Portfolio content is too large." }, { status: 413 });
  }
  if (typeof body.customDomain === "string") {
    const normalized = normalizeDomain(body.customDomain);
    if (normalized && !/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(normalized)) {
      return NextResponse.json({ error: "That doesn't look like a domain (e.g. yourname.com)." }, { status: 400 });
    }
    data.customDomain = normalized ? normalized : null;
  }
  if (typeof body.slug === "string") {
    const slug = body.slug.trim().toLowerCase();
    const error = validateSlug(slug);
    if (error) return NextResponse.json({ error }, { status: 400 });
    data.slug = slug;
  }

  let portfolio;
  try {
    portfolio = await prisma.portfolio.update({ where: { id }, data });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const target = String(err.meta?.target ?? "");
      return NextResponse.json(
        {
          error: target.includes("slug")
            ? "That URL is already taken. Try another."
            : "That domain is already connected to another portfolio.",
        },
        { status: 409 }
      );
    }
    throw err;
  }

  // Version history: at most one snapshot per 10 minutes, not one per autosave.
  if (data.content !== undefined || data.designSettings !== undefined) {
    const last = await prisma.portfolioVersion.findFirst({
      where: { portfolioId: id },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    if (!last || Date.now() - last.createdAt.getTime() > 10 * 60_000) {
      await prisma.portfolioVersion.create({
        data: {
          portfolioId: id,
          contentSnapshot: portfolio.content,
          designSnapshot: portfolio.designSettings,
        },
      });
    }
  }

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
