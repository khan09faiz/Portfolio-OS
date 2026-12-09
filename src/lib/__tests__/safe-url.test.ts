import { describe, expect, it } from "vitest";
import { safeHref } from "@/lib/safe-url";

describe("safeHref", () => {
  it("passes http(s) and mailto through unchanged", () => {
    expect(safeHref("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
    expect(safeHref("http://example.com")).toBe("http://example.com");
    expect(safeHref("mailto:me@example.com")).toBe("mailto:me@example.com");
    expect(safeHref("HTTPS://EXAMPLE.COM")).toBe("HTTPS://EXAMPLE.COM");
  });

  it("adds https:// to bare domains and paths", () => {
    expect(safeHref("github.com/me")).toBe("https://github.com/me");
    expect(safeHref("  linkedin.com/in/me  ")).toBe("https://linkedin.com/in/me");
    expect(safeHref("//cdn.example.com/x.png")).toBe("https://cdn.example.com/x.png");
  });

  it("drops dangerous or unknown schemes", () => {
    expect(safeHref("javascript:alert(1)")).toBeUndefined();
    expect(safeHref("JavaScript:alert(1)")).toBeUndefined();
    expect(safeHref("data:text/html,<script>alert(1)</script>")).toBeUndefined();
    expect(safeHref("vbscript:msgbox")).toBeUndefined();
    expect(safeHref("ftp://example.com")).toBeUndefined();
  });

  it("returns undefined for empty input", () => {
    expect(safeHref(undefined)).toBeUndefined();
    expect(safeHref("")).toBeUndefined();
    expect(safeHref("   ")).toBeUndefined();
  });
});
