import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { CLICK_TARGETS, recordClick, recordEngagement, visitInfo, type ClickTarget } from "@/lib/analytics";

const SECTION_IDS = new Set(["about", "experience", "projects", "skills", "education", "research", "achievements", "custom", "contact"]);
const ok = () => new NextResponse(null, { status: 204 });

/**
 * Beacons from live portfolio pages: link clicks and engagement. Public, so
 * it's rate-limited, validates everything, only touches published sites, and
 * only lets a visitor update their own visit. It always answers 204 so it
 * can't be used to probe what exists.
 */
export async function POST(req: Request) {
  if (rateLimit(`track:${clientIp(req)}`, 120, 10 * 60_000)) return ok();

  const body = await req.json().catch(() => ({}));
  const portfolioId = typeof body?.p === "string" ? body.p.slice(0, 40) : "";
  const viewId = typeof body?.v === "string" && /^[0-9a-f-]{36}$/i.test(body.v) ? body.v : undefined;
  if (!portfolioId) return ok();

  const portfolio = await prisma.portfolio.findUnique({ where: { id: portfolioId }, select: { status: true } });
  if (portfolio?.status !== "published") return ok();
  const info = visitInfo(req.headers);

  if (body.type === "engage" && viewId) {
    const sections = Array.isArray(body.sections) ? body.sections.filter((s: unknown): s is string => typeof s === "string" && SECTION_IDS.has(s)) : [];
    const ms = Number(body.ms);
    const scroll = Number(body.scroll);
    if (Number.isFinite(ms) && Number.isFinite(scroll)) await recordEngagement(portfolioId, viewId, { ms, scroll, sections }, info);
    return ok();
  }

  // Clicks (older pages send no `type`).
  const target = CLICK_TARGETS.includes(body?.t) ? (body.t as ClickTarget) : null;
  if (target) await recordClick(portfolioId, target, info, viewId);
  return ok();
}
