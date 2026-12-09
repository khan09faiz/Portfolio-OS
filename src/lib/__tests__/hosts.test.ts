import { describe, expect, it } from "vitest";
import { isAppHost } from "@/lib/hosts";

describe("isAppHost", () => {
  it("matches the app's own host, with or without www. and port", () => {
    expect(isAppHost("portfolioos.com", "portfolioos.com")).toBe(true);
    expect(isAppHost("www.portfolioos.com", "portfolioos.com")).toBe(true);
    expect(isAppHost("PortfolioOS.com:443", "portfolioos.com:443")).toBe(true);
  });

  it("matches localhost and Vercel preview URLs", () => {
    expect(isAppHost("localhost:3000", "portfolioos.com")).toBe(true);
    expect(isAppHost("my-branch-abc.vercel.app", "portfolioos.com")).toBe(true);
  });

  it("does not match visitors' domains, including lookalikes", () => {
    expect(isAppHost("jane.dev", "portfolioos.com")).toBe(false);
    expect(isAppHost("portfolioos.com.evil.dev", "portfolioos.com")).toBe(false);
    expect(isAppHost("evilportfolioos.com", "portfolioos.com")).toBe(false);
  });
});
