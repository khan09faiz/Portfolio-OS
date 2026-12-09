import { describe, expect, it } from "vitest";
import { hasUnpublishedChanges, liveSnapshot, snapshotKey, stableStringify } from "@/lib/snapshot";
import { defaultDesignSettings, normalizeDesign } from "@/lib/types";

describe("stableStringify", () => {
  it("ignores key order at every depth", () => {
    expect(stableStringify({ b: 1, a: { d: 2, c: [3, { f: 4, e: 5 }] } })).toBe(
      stableStringify({ a: { c: [3, { e: 5, f: 4 }], d: 2 }, b: 1 })
    );
  });

  it("keeps array order significant", () => {
    expect(stableStringify([1, 2])).not.toBe(stableStringify([2, 1]));
  });

  it("treats undefined-valued keys like missing keys, as JSON does", () => {
    expect(stableStringify({ a: 1, b: undefined })).toBe(stableStringify({ a: 1 }));
  });
});

describe("snapshotKey", () => {
  it("is equal for data that differs only by normalization", () => {
    const design = defaultDesignSettings("minimal");
    const legacyDesign = { ...design, sectionOrder: design.sectionOrder.filter((s) => s !== "custom") };
    expect(snapshotKey({ fullName: "Jane" }, legacyDesign)).toBe(
      snapshotKey({ fullName: "Jane", experience: [] }, normalizeDesign(legacyDesign))
    );
  });

  it("changes when content or design changes", () => {
    const design = defaultDesignSettings("minimal");
    const base = snapshotKey({ fullName: "Jane" }, design);
    expect(snapshotKey({ fullName: "Jane D" }, design)).not.toBe(base);
    expect(snapshotKey({ fullName: "Jane" }, { ...design, accentColor: "#ff0000" })).not.toBe(base);
  });
});

const content = JSON.stringify({ fullName: "Jane" });
const design = JSON.stringify(defaultDesignSettings("minimal"));
const published = {
  status: "published",
  content,
  designSettings: design,
  publishedContent: content,
  publishedDesign: design,
};

describe("hasUnpublishedChanges", () => {
  it("is false right after publishing", () => {
    expect(hasUnpublishedChanges(published)).toBe(false);
  });

  it("is true once the draft differs from what's live", () => {
    expect(hasUnpublishedChanges({ ...published, content: JSON.stringify({ fullName: "Jane Doe" }) })).toBe(true);
  });

  it("ignores differences in key order or normalization", () => {
    const reordered = JSON.stringify({ experience: [], fullName: "Jane" });
    expect(hasUnpublishedChanges({ ...published, content: reordered })).toBe(false);
  });

  it("is false for drafts, which have nothing live to differ from", () => {
    expect(
      hasUnpublishedChanges({ ...published, status: "draft", publishedContent: null, publishedDesign: null })
    ).toBe(false);
  });
});

describe("liveSnapshot", () => {
  it("serves the published copy, not the draft", () => {
    const live = liveSnapshot({ ...published, content: JSON.stringify({ fullName: "Draft only" }) });
    expect(live.profile.fullName).toBe("Jane");
  });

  it("falls back to the working copy for rows without a snapshot", () => {
    const live = liveSnapshot({ ...published, publishedContent: null, publishedDesign: null });
    expect(live.profile.fullName).toBe("Jane");
    expect(live.design.themeId).toBe("minimal");
  });
});
