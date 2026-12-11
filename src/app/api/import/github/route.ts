import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { auth, currentUserId, isGitHubAuthEnabled } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GITHUB_USERNAME_RE, GitHubError, importFromGitHub } from "@/lib/github";

/** The GitHub username linked to this account (from "Sign in with GitHub"), if any. */
export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { githubLogin: true } });
  return NextResponse.json({ login: user?.githubLogin ?? null, signInEnabled: isGitHubAuthEnabled });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = rateLimit(`github:${(session.user as { id: string }).id}`, 10, 10 * 60_000);
  if (limited) return limited;

  const body = await req.json().catch(() => ({}));
  // Accept "octocat", "@octocat" or a full profile URL.
  const raw = typeof body?.username === "string" ? body.username.trim() : "";
  const username = raw.replace(/^@/, "").replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "").split(/[/?#]/)[0];
  if (!GITHUB_USERNAME_RE.test(username)) {
    return NextResponse.json({ error: "Enter a GitHub username, like octocat." }, { status: 400 });
  }

  try {
    const result = await importFromGitHub(username);
    return NextResponse.json({ profile: result.profile, repoCount: result.repoCount, engine: "github", warnings: [] });
  } catch (err) {
    if (err instanceof GitHubError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "Couldn't reach GitHub. Try again shortly." }, { status: 502 });
  }
}
