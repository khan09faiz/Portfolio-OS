import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { appUrl } from "@/lib/app-url";
import { DEPLOY_STEPS } from "@/lib/deploy/run";

/** Progress of a deploy, polled by the dialog. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  let d = await prisma.deployment.findUnique({ where: { id }, include: { portfolio: { select: { slug: true } } } });
  if (!d || d.userId !== userId) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // If the server restarted mid-deploy, don't leave the user waiting forever.
  if ((d.status === "queued" || d.status === "running") && Date.now() - d.createdAt.getTime() > 2 * 60_000) {
    d = await prisma.deployment.update({
      where: { id },
      data: { status: "failed", error: "The deploy was interrupted. Please try again.", finishedAt: new Date() },
      include: { portfolio: { select: { slug: true } } },
    });
  }

  return NextResponse.json({
    status: d.status,
    step: d.step,
    error: d.error,
    steps: DEPLOY_STEPS,
    url: d.status === "live" ? appUrl(`/u/${d.portfolio.slug}`) : null,
  });
}
