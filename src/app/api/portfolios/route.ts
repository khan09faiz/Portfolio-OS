import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uniqueSlug } from "@/lib/slug";
import { EMPTY_PROFILE, defaultDesignSettings } from "@/lib/types";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const portfolios = await prisma.portfolio.findMany({
    where: { userId: (session.user as { id: string }).id },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ portfolios });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const title = typeof body?.title === "string" && body.title.trim() ? body.title : "Untitled Portfolio";
  const themeId = typeof body?.themeId === "string" ? body.themeId : "minimal";
  const content = body?.content ?? EMPTY_PROFILE;

  const userId = (session.user as { id: string }).id;
  const slug = await uniqueSlug(content?.fullName || title);

  const portfolio = await prisma.portfolio.create({
    data: {
      userId,
      title,
      slug,
      themeId,
      content: JSON.stringify(content),
      designSettings: JSON.stringify(defaultDesignSettings(themeId)),
    },
  });

  return NextResponse.json({ portfolio });
}
