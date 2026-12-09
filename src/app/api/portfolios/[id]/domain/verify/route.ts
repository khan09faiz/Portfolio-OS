import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { checkDomainVerification, domainState } from "@/lib/domain-verification";

/**
 * POST — look up the pending domain's TXT record. On success the domain
 * starts serving this portfolio. DNS is the source of truth: if another
 * portfolio had this domain, whoever proves control now takes it over.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = rateLimit(`domain-verify:${userId}`, 10, 10 * 60_000);
  if (limited) return limited;

  const { id } = await params;
  const portfolio = await prisma.portfolio.findUnique({ where: { id } });
  if (!portfolio || portfolio.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const domain = portfolio.pendingDomain;
  const token = portfolio.domainVerificationToken;
  if (!domain || !token) {
    return NextResponse.json({ error: "There's no domain waiting to be verified." }, { status: 400 });
  }

  const result = await checkDomainVerification(domain, token);
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: 422 });

  const [, updated] = await prisma.$transaction([
    prisma.portfolio.updateMany({
      where: { customDomain: domain, NOT: { id } },
      data: { customDomain: null, domainVerifiedAt: null },
    }),
    prisma.portfolio.update({
      where: { id },
      data: {
        customDomain: domain,
        domainVerifiedAt: new Date(),
        pendingDomain: null,
        domainVerificationToken: null,
      },
    }),
  ]);
  return NextResponse.json({ domain: domainState(updated) });
}
