import {
  normalizeDesign,
  normalizeProfile,
  type DesignSettings,
  type ProfileContent,
} from "@/lib/types";

/** JSON.stringify with object keys sorted, so equal data always gives an equal string. */
export function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v
  );
}

/**
 * A comparison key for a portfolio's content + design. Normalizes first, so a
 * snapshot saved by an older version (missing a newer section, say) still
 * compares equal to the same data after the editor has normalized it.
 */
export function snapshotKey(
  content: Partial<ProfileContent>,
  design: Partial<DesignSettings>
): string {
  return stableStringify({ content: normalizeProfile(content), design: normalizeDesign(design) });
}

type StoredPortfolio = {
  status: string;
  content: string;
  designSettings: string;
  publishedContent: string | null;
  publishedDesign: string | null;
};

/**
 * What visitors see. Falls back to the working copy only for a published row
 * that has no snapshot, which nothing in the app writes any more.
 */
export function liveSnapshot(p: StoredPortfolio): { profile: ProfileContent; design: DesignSettings } {
  return {
    profile: normalizeProfile(JSON.parse(p.publishedContent ?? p.content)),
    design: normalizeDesign(JSON.parse(p.publishedDesign ?? p.designSettings)),
  };
}

/** True when a published portfolio has edits that visitors can't see yet. */
export function hasUnpublishedChanges(p: StoredPortfolio): boolean {
  if (p.status !== "published" || p.publishedContent === null || p.publishedDesign === null) {
    return false;
  }
  if (p.content === p.publishedContent && p.designSettings === p.publishedDesign) return false;
  return (
    snapshotKey(JSON.parse(p.content), JSON.parse(p.designSettings)) !==
    snapshotKey(JSON.parse(p.publishedContent), JSON.parse(p.publishedDesign))
  );
}
