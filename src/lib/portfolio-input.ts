/** Largest serialized ProfileContent we accept, in characters. */
export const MAX_CONTENT_LENGTH = 500_000;

type EditableFields = { title?: string; content?: string; designSettings?: string };

/**
 * Pulls the editor-owned fields (title, content, design) out of a request
 * body and serializes them for storage. Shared by autosave and publish so
 * both apply the same limits.
 */
export function editableFields(
  body: Record<string, unknown>
): { ok: true; data: EditableFields } | { ok: false; error: string } {
  const data: EditableFields = {};
  if (typeof body.title === "string") data.title = body.title.slice(0, 120);
  if (body.content !== undefined) data.content = JSON.stringify(body.content);
  if (body.designSettings !== undefined) data.designSettings = JSON.stringify(body.designSettings);
  if (data.content !== undefined && data.content.length > MAX_CONTENT_LENGTH) {
    return { ok: false, error: "Portfolio content is too large." };
  }
  return { ok: true, data };
}
