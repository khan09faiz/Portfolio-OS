import { describe, expect, it } from "vitest";
import {
  checkDomainVerification,
  domainState,
  newVerificationToken,
  txtRecordsContain,
  verificationRecord,
} from "@/lib/domain-verification";

const dnsError = (code: string) => Object.assign(new Error(code), { code });

describe("verificationRecord", () => {
  it("puts the token under a dedicated subdomain", () => {
    expect(verificationRecord("jane.dev", "abc")).toEqual({
      name: "_portfolio-os.jane.dev",
      value: "portfolio-os-verify=abc",
    });
  });
});

describe("newVerificationToken", () => {
  it("is 32 hex characters and unique", () => {
    const a = newVerificationToken();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(newVerificationToken()).not.toBe(a);
  });
});

describe("txtRecordsContain", () => {
  it("joins chunked TXT records before comparing", () => {
    expect(txtRecordsContain([["portfolio-os-", "verify=abc"]], "portfolio-os-verify=abc")).toBe(true);
  });

  it("finds the value among other TXT records", () => {
    expect(txtRecordsContain([["v=spf1 -all"], ["portfolio-os-verify=abc"]], "portfolio-os-verify=abc")).toBe(true);
  });

  it("requires an exact match", () => {
    expect(txtRecordsContain([["portfolio-os-verify=abcd"]], "portfolio-os-verify=abc")).toBe(false);
    expect(txtRecordsContain([], "portfolio-os-verify=abc")).toBe(false);
  });
});

describe("checkDomainVerification", () => {
  it("passes when the expected record is published", async () => {
    let asked = "";
    const result = await checkDomainVerification("jane.dev", "tok", async (name) => {
      asked = name;
      return [["portfolio-os-verify=tok"]];
    });
    expect(asked).toBe("_portfolio-os.jane.dev");
    expect(result).toEqual({ ok: true });
  });

  it("explains a missing record", async () => {
    for (const code of ["ENOTFOUND", "ENODATA"]) {
      const result = await checkDomainVerification("jane.dev", "tok", async () => {
        throw dnsError(code);
      });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.reason).toMatch(/No TXT record found/);
    }
  });

  it("explains a wrong value", async () => {
    const result = await checkDomainVerification("jane.dev", "tok", async () => [["portfolio-os-verify=other"]]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/not the expected value/);
  });

  it("reports other DNS failures without blaming the user", async () => {
    const result = await checkDomainVerification("jane.dev", "tok", async () => {
      throw dnsError("ETIMEOUT");
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/Couldn't look up/);
  });
});

describe("domainState", () => {
  it("includes the TXT record only while a domain is pending", () => {
    const verifiedAt = new Date("2026-01-02T03:04:05Z");
    expect(
      domainState({ customDomain: "jane.dev", domainVerifiedAt: verifiedAt, pendingDomain: null, domainVerificationToken: null })
    ).toEqual({ customDomain: "jane.dev", verifiedAt: "2026-01-02T03:04:05.000Z", pendingDomain: null, record: null });

    expect(
      domainState({ customDomain: null, domainVerifiedAt: null, pendingDomain: "new.dev", domainVerificationToken: "t" })
        .record
    ).toEqual({ name: "_portfolio-os.new.dev", value: "portfolio-os-verify=t" });
  });
});
