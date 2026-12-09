import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAppHost } from "@/lib/hosts";
import { isValidDomain, normalizeDomain } from "@/lib/portfolio-validation";
import { domainState, newVerificationToken } from "@/lib/domain-verification";

type Params = { params: Promise<{ id: string }> };

async function ownedPortfolio(id: string) {
  const userId = await currentUserId();
  if (!userId) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const portfolio = await prisma.portfolio.findUnique({ where: { id } });
  if (!portfolio || portfolio.userId !== userId) {
    return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  return { portfolio };
}

/**
 * POST { domain } — start connecting a domain. It isn't served until
 * /domain/verify finds the TXT record; a domain already connected keeps
 * serving in the meantime.
 */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const { portfolio, error } = await ownedPortfolio(id);
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const domain = normalizeDomain(typeof body?.domain === "string" ? body.domain : "");
  if (!isValidDomain(domain)) {
    return NextResponse.json({ error: "That doesn't look like a domain (e.g. yourname.com)." }, { status: 400 });
  }
  if (isAppHost(domain)) {
    return NextResponse.json({ error: "That's this app's own domain — use your own." }, { status: 400 });
  }
  if (domain === portfolio.customDomain) {
    return NextResponse.json({ domain: domainState(portfolio) });
  }

  const updated = await prisma.portfolio.update({
    where: { id },
    data: {
      pendingDomain: domain,
      // Keep the token when re-submitting the same domain, so a TXT record
      // that's already been added stays valid.
      domainVerificationToken:
        domain === portfolio.pendingDomain && portfolio.domainVerificationToken
          ? portfolio.domainVerificationToken
          : newVerificationToken(),
    },
  });
  return NextResponse.json({ domain: domainState(updated) });
}

/** DELETE { target: "pending" | "connected" } — cancel a pending domain or disconnect the live one. */
export async function DELETE(req: Request, { params }: Params) {
  const { id } = await params;
  const { error } = await ownedPortfolio(id);
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const data =
    body?.target === "connected"
      ? { customDomain: null, domainVerifiedAt: null }
      : { pendingDomain: null, domainVerificationToken: null };
  const updated = await prisma.portfolio.update({ where: { id }, data });
  return NextResponse.json({ domain: domainState(updated) });
}
