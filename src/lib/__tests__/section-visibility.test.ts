import { describe, expect, it } from "vitest";
import { hasContent, visibleSections } from "@/components/portfolio/section-visibility";
import { DEFAULT_SECTION_ORDER, normalizeProfile } from "@/lib/types";

describe("section visibility", () => {
  const profile = normalizeProfile({
    fullName: "Jane",
    summary: "Hello",
    projects: [{ id: "p1", title: "Thing" }],
    customSections: [{ id: "c1", title: "  ", body: "" }],
  });

  it("only shows sections that have content", () => {
    expect(visibleSections(profile, DEFAULT_SECTION_ORDER, [])).toEqual(["hero", "about", "projects"]);
  });

  it("respects hidden sections and the given order", () => {
    expect(visibleSections(profile, ["projects", "hero", "about"], ["about"])).toEqual(["projects", "hero"]);
  });

  it("treats blank custom sections as empty", () => {
    expect(hasContent(profile, "custom")).toBe(false);
  });

  it("shows contact for a social link even without an email", () => {
    expect(hasContent(normalizeProfile({ fullName: "J", social: { github: "gh.com/j" } }), "contact")).toBe(true);
    expect(hasContent(normalizeProfile({ fullName: "J", social: { github: "" } }), "contact")).toBe(false);
  });
});
