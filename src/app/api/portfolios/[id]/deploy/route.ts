import { NextResponse, after } from "next/server";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { appUrl } from "@/lib/app-url";
import { validateSlug } from "@/lib/slug";
import { normalizeProfile } from "@/lib/types";
import { checkReadiness, isReady } from "@/lib/deploy/readiness";
import { runDeployment, sourceHash, takeDown, type DeployRequest } from "@/lib/deploy/run";

const DEPLOYS_PER_DAY = 10;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function load(id: string) {
  const userId = await currentUserId();
  if (!userId) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const portfolio = await prisma.portfolio.findUnique({ where: { id } });
  // Same response for "doesn't exist" and "not yours".
  if (!portfolio || portfolio.userId !== userId) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  return { userId, portfolio };
}

/** Everything the Deploy dialog needs: checklist, prefilled details, current live state. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await load(id);
  if ("error" in r) return r.error;
  const { userId, portfolio } = r;

  const [user, otherLive, latest] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerifiedAt: true } }),
    prisma.portfolio.findFirst({ where: { userId, status: "published", NOT: { id } }, select: { id: true, title: true, slug: true } }),
    prisma.deployment.findFirst({ where: { portfolioId: id }, orderBy: { createdAt: "desc" } }),
  ]);
  const profile = normalizeProfile(JSON.parse(portfolio.content));
  const lastOptions = latest ? (JSON.parse(latest.options) as DeployRequest) : null;
  const live = portfolio.status === "published";

  return NextResponse.json({
    checks: checkReadiness(profile),
    emailVerified: Boolean(user?.emailVerifiedAt),
    accountEmail: user?.email,
    otherLive,
    live: live
      ? {
          url: appUrl(`/u/${portfolio.slug}`),
          deployedAt: portfolio.deployedAt,
          hasChanges: portfolio.liveSourceHash !== sourceHash(portfolio.content, portfolio.designSettings),
        }
      : null,
    defaults: {
      slug: portfolio.slug,
      contactEmail: lastOptions?.contactEmail ?? profile.email ?? user?.email ?? "",
      show: lastOptions?.show ?? { email: true, phone: false, location: Boolean(profile.location) },
      hasPhone: Boolean(profile.phone?.trim()),
      hasLocation: Boolean(profile.location?.trim()),
    },
    latest: latest ? { id: latest.id, status: latest.status, error: latest.error } : null,
  });
}

/** Start a deploy. Validates everything up front, then does the work in the background. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await load(id);
  if ("error" in r) return r.error;
  const { userId, portfolio } = r;

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { emailVerifiedAt: true } });
  if (!user?.emailVerifiedAt) return NextResponse.json({ error: "Confirm your email first.", code: "verify" }, { status: 403 });

  const since = new Date(Date.now() - 24 * 60 * 60_000);
  const [recent, running] = await Promise.all([
    prisma.deployment.count({ where: { userId, createdAt: { gte: since } } }),
    prisma.deployment.findFirst({ where: { userId, status: { in: ["queued", "running"] }, createdAt: { gte: new Date(Date.now() - 2 * 60_000) } } }),
  ]);
  if (running) return NextResponse.json({ deploymentId: running.id }, { status: 202 });
  if (recent >= DEPLOYS_PER_DAY) {
    return NextResponse.json({ error: `You've deployed ${DEPLOYS_PER_DAY} times today. Try again tomorrow.` }, { status: 429 });
  }

  if (!isReady(checkReadiness(normalizeProfile(JSON.parse(portfolio.content))))) {
    return NextResponse.json({ error: "Finish the checklist first.", code: "not_ready" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const slug = typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const slugError = validateSlug(slug);
  if (slugError) return NextResponse.json({ error: slugError, field: "slug" }, { status: 400 });
  const taken = await prisma.portfolio.findFirst({ where: { slug, NOT: { id } }, select: { id: true } });
  if (taken) return NextResponse.json({ error: "That address is taken. Try another.", field: "slug" }, { status: 409 });

  const show = {
    email: body?.show?.email !== false,
    phone: body?.show?.phone === true,
    location: body?.show?.location === true,
  };
  const contactEmail = typeof body?.contactEmail === "string" ? body.contactEmail.trim() : "";
  if (show.email && !EMAIL_RE.test(contactEmail)) {
    return NextResponse.json({ error: "Enter the email visitors should contact you at.", field: "contactEmail" }, { status: 400 });
  }

  const otherLive = await prisma.portfolio.findFirst({ where: { userId, status: "published", NOT: { id } }, select: { id: true } });
  if (otherLive && body?.replaceOther !== true) {
    return NextResponse.json({ error: "You already have a live site.", code: "has_live" }, { status: 409 });
  }

  const options: DeployRequest = { slug, contactEmail: contactEmail || undefined, show, replaceOther: Boolean(otherLive) };
  const deployment = await prisma.deployment.create({
    data: { portfolioId: id, userId, options: JSON.stringify(options) },
  });
  after(() => runDeployment(deployment.id));
  return NextResponse.json({ deploymentId: deployment.id }, { status: 202 });
}

/** Take the site offline. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await load(id);
  if ("error" in r) return r.error;
  await takeDown(id, r.userId);
  return NextResponse.json({ ok: true });
}
