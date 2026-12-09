import { describe, expect, it } from "vitest";
import { MAX_CONTENT_LENGTH, editableFields } from "@/lib/portfolio-input";

describe("editableFields", () => {
  it("serializes content and design and trims long titles", () => {
    const result = editableFields({ title: "x".repeat(200), content: { fullName: "J" }, designSettings: { themeId: "minimal" } });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.title).toHaveLength(120);
    expect(result.data.content).toBe('{"fullName":"J"}');
    expect(result.data.designSettings).toBe('{"themeId":"minimal"}');
  });

  it("only includes fields that were sent", () => {
    const result = editableFields({ slug: "ignored" });
    expect(result).toEqual({ ok: true, data: {} });
  });

  it("rejects oversized content", () => {
    const result = editableFields({ content: { summary: "x".repeat(MAX_CONTENT_LENGTH) } });
    expect(result.ok).toBe(false);
  });
});
