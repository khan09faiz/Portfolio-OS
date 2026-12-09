import { describe, expect, it } from "vitest";
import {
  DEFAULT_SECTION_ORDER,
  EMPTY_PROFILE,
  normalizeDesign,
  normalizeProfile,
  type SectionId,
} from "@/lib/types";

describe("normalizeDesign", () => {
  it("fills every field from the theme's defaults", () => {
    const d = normalizeDesign({ themeId: "developer" });
    expect(d.themeId).toBe("developer");
    expect(d.mode).toBe("dark");
    expect(d.fontFamily).toBe("JetBrains Mono");
    expect(d.sectionOrder).toEqual(DEFAULT_SECTION_ORDER);
    expect(d.hiddenSections).toEqual([]);
  });

  it("falls back to the minimal theme for an empty object", () => {
    expect(normalizeDesign({}).themeId).toBe("minimal");
  });

  it("keeps the user's order and inserts sections added since, before contact", () => {
    const saved: SectionId[] = ["hero", "projects", "about", "contact"];
    const d = normalizeDesign({ sectionOrder: saved });
    expect(d.sectionOrder.slice(0, 3)).toEqual(["hero", "projects", "about"]);
    expect(d.sectionOrder.at(-1)).toBe("contact");
    expect(new Set(d.sectionOrder)).toEqual(new Set(DEFAULT_SECTION_ORDER));
    expect(d.sectionOrder).toHaveLength(DEFAULT_SECTION_ORDER.length);
  });

  it("drops unknown section ids", () => {
    const d = normalizeDesign({ sectionOrder: ["hero", "bogus" as SectionId] });
    expect(d.sectionOrder).not.toContain("bogus");
  });

  it("coerces an invalid mode to the theme default", () => {
    const d = normalizeDesign({ themeId: "minimal", mode: "sepia" as "light" });
    expect(d.mode).toBe("light");
  });
});

describe("normalizeProfile", () => {
  it("fills missing lists so renderers can map over them", () => {
    const p = normalizeProfile({ fullName: "Jane" });
    expect(p.fullName).toBe("Jane");
    expect(p.experience).toEqual([]);
    expect(p.social).toEqual({});
  });

  it("keeps provided values", () => {
    const p = normalizeProfile({ ...EMPTY_PROFILE, fullName: "Jane", social: { github: "x" } });
    expect(p.social).toEqual({ github: "x" });
  });
});
