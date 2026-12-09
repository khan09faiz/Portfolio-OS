import { describe, expect, it } from "vitest";
import { isValidDomain, normalizeDomain, validateSlug } from "@/lib/portfolio-validation";

describe("validateSlug", () => {
  it("accepts lowercase letters, numbers and inner hyphens", () => {
    expect(validateSlug("jane-doe")).toBeNull();
    expect(validateSlug("abc")).toBeNull();
    expect(validateSlug("a1-b2-c3")).toBeNull();
    expect(validateSlug("a".repeat(60))).toBeNull();
  });

  it("rejects bad shapes", () => {
    for (const slug of ["ab", "a".repeat(61), "-abc", "abc-", "Abc", "a_b", "a b", "a.b", ""]) {
      expect(validateSlug(slug), slug).not.toBeNull();
    }
  });

  it("rejects reserved words", () => {
    expect(validateSlug("dashboard")).toMatch(/reserved/);
    expect(validateSlug("api")).not.toBeNull();
  });
});

describe("normalizeDomain", () => {
  it("strips protocol, path and case", () => {
    expect(normalizeDomain("  HTTPS://Jane.Dev/about?x=1 ")).toBe("jane.dev");
    expect(normalizeDomain("http://www.jane.dev/")).toBe("www.jane.dev");
    expect(normalizeDomain("jane.dev")).toBe("jane.dev");
  });
});

describe("isValidDomain", () => {
  it("accepts ordinary domains", () => {
    expect(isValidDomain("jane.dev")).toBe(true);
    expect(isValidDomain("portfolio.jane-doe.co.uk")).toBe(true);
  });

  it("rejects hosts that aren't public domains", () => {
    for (const d of ["localhost", "jane", "jane.", "127.0.0.1", "jane.d", "ja ne.dev", "jane.dev:3000"]) {
      expect(isValidDomain(d), d).toBe(false);
    }
  });
});
