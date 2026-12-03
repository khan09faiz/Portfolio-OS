/**
 * Turn a user-entered link into something safe to put in an href on a public
 * page: http(s) and mailto pass through, bare domains ("github.com/me") get
 * https://, and any other scheme (javascript:, data:, …) is dropped.
 */
export function safeHref(input?: string): string | undefined {
  const url = input?.trim();
  if (!url) return undefined;
  if (/^(https?:\/\/|mailto:)/i.test(url)) return url;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return undefined;
  return `https://${url.replace(/^\/+/, "")}`;
}
