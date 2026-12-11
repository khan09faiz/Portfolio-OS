import { createHash } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeProfile } from "@/lib/types";
import { checkReadiness, isReady } from "@/lib/deploy/readiness";
import { buildSnapshot, type DeployOptions } from "@/lib/deploy/snapshot";

/**
 * The background half of "Deploy". The API route records a queued
 * Deployment and returns immediately; this runs after the response, step by
 * step, writing progress to the row so the dialog can show it.
 *
 * Every rule the route checked is checked again here, against the data as it
 * is now, so nothing can change in between.
 */

export const DEPLOY_STEPS = [
  { id: "checking", label: "Checking your portfolio" },
  { id: "building", label: "Cleaning content & applying privacy settings" },
  { id: "publishing", label: "Putting your site online" },
  { id: "finishing", label: "Updating search engine sitemap" },
] as const;

export const sourceHash = (content: string, design: string) =>
  createHash("sha256").update(content).update("\u0000").update(design).digest("hex");

export type DeployRequest = DeployOptions & { replaceOther?: boolean };

class DeployError extends Error {}

export async function runDeployment(deploymentId: string): Promise<void> {
  const setStep = (step: string) =>
    prisma.deployment.update({ where: { id: deploymentId }, data: { status: "running", step } });

  try {
    const d = await prisma.deployment.findUnique({
      where: { id: deploymentId },
      include: { portfolio: true, user: { select: { emailVerifiedAt: true } } },
    });
    if (!d || d.status !== "queued") return;
    const opts = JSON.parse(d.options) as DeployRequest;

    await setStep("checking");
    if (d.portfolio.userId !== d.userId) throw new DeployError("You can only deploy your own portfolio.");
    if (!d.user.emailVerifiedAt) throw new DeployError("Confirm your email before deploying.");
    const profile = normalizeProfile(JSON.parse(d.portfolio.content));
    if (!isReady(checkReadiness(profile))) throw new DeployError("Your portfolio isn't complete yet. Open the checklist to see what's missing.");

    await setStep("building");
    const snap = buildSnapshot(profile, JSON.parse(d.portfolio.designSettings), opts);
    if ("error" in snap) throw new DeployError(snap.error);

    await setStep("publishing");
    const otherLive = await prisma.portfolio.findMany({
      where: { userId: d.userId, status: "published", NOT: { id: d.portfolioId } },
      select: { id: true },
    });
    if (otherLive.length && !opts.replaceOther) {
      throw new DeployError("You already have a live site. Each account can have one — choose to replace it.");
    }
    try {
      await prisma.$transaction([
        // One live site per account: take any other one down.
        prisma.portfolio.updateMany({
          where: { id: { in: otherLive.map((p) => p.id) } },
          data: { status: "draft", liveContent: null, liveDesign: null, liveSourceHash: null },
        }),
        prisma.deployment.updateMany({
          where: { userId: d.userId, status: "live" },
          data: { status: "replaced" },
        }),
        prisma.portfolio.update({
          where: { id: d.portfolioId },
          data: {
            status: "published",
            slug: opts.slug,
            liveContent: JSON.stringify(snap.content),
            liveDesign: JSON.stringify(snap.design),
            liveSourceHash: sourceHash(d.portfolio.content, d.portfolio.designSettings),
            deployedAt: new Date(),
            publishedAt: d.portfolio.publishedAt ?? new Date(),
          },
        }),
        prisma.portfolioVersion.create({
          data: { portfolioId: d.portfolioId, contentSnapshot: d.portfolio.content, designSnapshot: d.portfolio.designSettings },
        }),
      ]);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new DeployError("Someone just took that address. Pick another and deploy again.");
      }
      throw err;
    }

    // The sitemap and public pages read from the database on each request,
    // so there's nothing to rebuild; this step is where a CDN purge would go.
    await setStep("finishing");
    await prisma.deployment.update({
      where: { id: deploymentId },
      data: { status: "live", step: null, finishedAt: new Date() },
    });
  } catch (err) {
    const message = err instanceof DeployError ? err.message : "Something went wrong while deploying. Please try again.";
    if (!(err instanceof DeployError)) console.error("[deploy]", err);
    await prisma.deployment
      .update({ where: { id: deploymentId }, data: { status: "failed", error: message, finishedAt: new Date() } })
      .catch(() => {});
  }
}

/** Take a live site offline. */
export async function takeDown(portfolioId: string, userId: string) {
  await prisma.$transaction([
    prisma.portfolio.update({
      where: { id: portfolioId },
      data: { status: "draft", liveContent: null, liveDesign: null, liveSourceHash: null },
    }),
    prisma.deployment.updateMany({ where: { portfolioId, userId, status: "live" }, data: { status: "taken_down" } }),
  ]);
}
