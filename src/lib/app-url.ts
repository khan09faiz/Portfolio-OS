export function appUrl(path = ""): string {
  const host = process.env.APP_HOST || "localhost:3000";
  const protocol = host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https";
  return `${protocol}://${host}${path}`;
}
