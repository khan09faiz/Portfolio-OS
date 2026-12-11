import type { ProfileContent, Project } from "@/lib/types";
import { lookupSkill } from "@/lib/extract/lexicon";
import { readCache, writeCache } from "@/lib/ai";

/**
 * Builds profile data from a GitHub user's public profile and repositories.
 * Only public data, mapped field-for-field — no text is generated. Works
 * without a token (60 requests/hour per server IP); set GITHUB_TOKEN (any
 * classic token with no scopes) to raise that to 5,000/hour.
 */

export const GITHUB_USERNAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

type GhUser = { login: string; name: string | null; bio: string | null; blog: string | null; location: string | null; html_url: string; twitter_username: string | null; email: string | null; avatar_url: string };
type GhRepo = { name: string; description: string | null; html_url: string; homepage: string | null; language: string | null; topics?: string[]; stargazers_count: number; fork: boolean; archived: boolean; pushed_at: string };

export class GitHubError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function gh<T>(path: string): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "portfolio-os", "X-GitHub-Api-Version": "2022-11-28" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com${path}`, { headers, cache: "no-store" });
  if (res.status === 404) throw new GitHubError("No GitHub user with that username.", 404);
  if (res.status === 403 || res.status === 429) throw new GitHubError("GitHub is rate-limiting us right now. Try again in a few minutes.", 429);
  if (!res.ok) throw new GitHubError("Couldn't reach GitHub. Try again shortly.", 502);
  return (await res.json()) as T;
}

export type GithubImport = { profile: Partial<ProfileContent>; repoCount: number; avatarUrl: string };

export async function importFromGitHub(username: string, maxRepos = 8): Promise<GithubImport> {
  const key = `github:${username.toLowerCase()}:${maxRepos}`;
  const cached = await readCache<GithubImport>(key);
  if (cached) return cached;

  const [user, repos] = await Promise.all([
    gh<GhUser>(`/users/${encodeURIComponent(username)}`),
    gh<GhRepo[]>(`/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed&type=owner`),
  ]);

  const own = repos.filter((r) => !r.fork && r.name.toLowerCase() !== user.login.toLowerCase());
  // Best work first: starred, described, recently active.
  const ranked = [...own].sort(
    (a, b) =>
      b.stargazers_count - a.stargazers_count ||
      Number(Boolean(b.description)) - Number(Boolean(a.description)) ||
      Number(a.archived) - Number(b.archived) ||
      Date.parse(b.pushed_at) - Date.parse(a.pushed_at)
  );

  const projects: Project[] = ranked.slice(0, maxRepos).map((r) => {
    const tech = [r.language, ...(r.topics ?? [])]
      .filter((t): t is string => Boolean(t))
      .map((t) => lookupSkill(t.replace(/-/g, " "))?.name ?? lookupSkill(t)?.name ?? (t === r.language ? t : null))
      .filter((t): t is string => Boolean(t));
    return {
      id: `gh-${r.name}`,
      title: r.name,
      description: r.description ?? undefined,
      technologies: [...new Set(tech)],
      githubUrl: r.html_url,
      demoUrl: r.homepage && /^https?:\/\//i.test(r.homepage) ? r.homepage : undefined,
    };
  });

  // Languages across all their own repos, most-used first.
  const counts = new Map<string, number>();
  for (const r of own) if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  const languages = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l);

  const blog = user.blog?.trim();
  const profile: Partial<ProfileContent> = {
    fullName: user.name ?? "",
    summary: user.bio ?? undefined,
    location: user.location ?? undefined,
    email: user.email ?? undefined,
    social: {
      github: user.html_url,
      website: blog ? (/^https?:\/\//i.test(blog) ? blog : `https://${blog}`) : undefined,
      twitter: user.twitter_username ? `https://x.com/${user.twitter_username}` : undefined,
    },
    projects,
    skills: languages.length ? [{ id: "gh-langs", category: "Programming Languages", skills: languages }] : [],
    experience: [],
    education: [],
    publications: [],
    achievements: [],
  };

  const result = { profile, repoCount: own.length, avatarUrl: user.avatar_url };
  await writeCache(key, result, 60 * 60_000);
  return result;
}
