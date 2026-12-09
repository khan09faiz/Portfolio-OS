import { randomBytes } from "node:crypto";
import { resolveTxt } from "node:dns/promises";

/**
 * Custom-domain ownership is proven with a DNS TXT record, the same way most
 * hosts do it: only someone who controls the domain's DNS can publish
 * `portfolio-os-verify=<token>` at `_portfolio-os.<domain>`.
 */

export function newVerificationToken(): string {
  return randomBytes(16).toString("hex");
}

export function verificationRecord(domain: string, token: string) {
  return { name: `_portfolio-os.${domain}`, value: `portfolio-os-verify=${token}` };
}

/** DNS splits long TXT values into chunks; a record matches if its joined chunks equal the value. */
export function txtRecordsContain(records: string[][], value: string): boolean {
  return records.some((chunks) => chunks.join("").trim() === value);
}

export type VerificationResult = { ok: true } | { ok: false; reason: string };

type TxtResolver = (hostname: string) => Promise<string[][]>;

export async function checkDomainVerification(
  domain: string,
  token: string,
  resolve: TxtResolver = resolveTxt
): Promise<VerificationResult> {
  const { name, value } = verificationRecord(domain, token);
  let records: string[][];
  try {
    records = await resolve(name);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOTFOUND" || code === "ENODATA") {
      return {
        ok: false,
        reason: `No TXT record found at ${name} yet. DNS changes can take a while to spread — try again in a few minutes.`,
      };
    }
    return { ok: false, reason: "Couldn't look up that domain's DNS right now. Try again shortly." };
  }
  if (txtRecordsContain(records, value)) return { ok: true };
  return {
    ok: false,
    reason: `Found a TXT record at ${name}, but not the expected value. Check it matches exactly.`,
  };
}

type DomainFields = {
  customDomain: string | null;
  domainVerifiedAt: Date | null;
  pendingDomain: string | null;
  domainVerificationToken: string | null;
};

/** What the editor needs to show a portfolio's domain status. Safe to send to the owner. */
export function domainState(p: DomainFields) {
  return {
    customDomain: p.customDomain,
    verifiedAt: p.domainVerifiedAt?.toISOString() ?? null,
    pendingDomain: p.pendingDomain,
    record:
      p.pendingDomain && p.domainVerificationToken
        ? verificationRecord(p.pendingDomain, p.domainVerificationToken)
        : null,
  };
}

export type DomainState = ReturnType<typeof domainState>;
