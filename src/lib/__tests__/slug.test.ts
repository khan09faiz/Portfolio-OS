import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { slugify } = await import("@/lib/slug");

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Jane Doe")).toBe("jane-doe");
    expect(slugify("  Jane   Q.  Doe  ")).toBe("jane-q-doe");
  });

  it("drops characters outside a-z, 0-9 and hyphen", () => {
    expect(slugify("Zoë O'Brien!")).toBe("zo-obrien");
    expect(slugify("C++ & Rust")).toBe("c-rust");
  });

  it("collapses and trims hyphens", () => {
    expect(slugify("--a---b--")).toBe("a-b");
  });

  it("returns an empty string when nothing usable is left", () => {
    expect(slugify("!!!")).toBe("");
  });
});
