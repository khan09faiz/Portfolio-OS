import { describe, expect, it } from "vitest";
import { contrastRatio, readableAccent } from "@/lib/color";

const BACKGROUND = { light: "#ffffff", dark: "#141414" } as const;

describe("readableAccent", () => {
  it("leaves an already-legible accent alone", () => {
    expect(readableAccent("#111111", "light")).toBe("#111111");
    expect(readableAccent("#58a6ff", "dark")).toBe("#58a6ff");
  });

  it.each(["#ffed66", "#ff5e5b", "#00b4a6", "#6366f1", "#ffffff", "#000000", "#777777", "#2563eb"])(
    "makes %s pass WCAG AA (4.5:1) in both modes",
    (accent) => {
      for (const mode of ["light", "dark"] as const) {
        const ratio = contrastRatio(readableAccent(accent, mode), BACKGROUND[mode]);
        expect(ratio).not.toBeNull();
        expect(ratio!).toBeGreaterThanOrEqual(4.5);
      }
    }
  );

  it("passes malformed colors through untouched", () => {
    expect(readableAccent("tomato", "light")).toBe("tomato");
  });
});
