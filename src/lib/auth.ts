import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
const githubEnabled = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
const OAUTH = new Set(["google", "github"]);

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.passwordHash) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return { id: user.id, email: user.email, name: user.name ?? undefined };
      },
    }),
    ...(googleEnabled
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
    ...(githubEnabled
      ? [
          GitHub({
            clientId: process.env.GITHUB_CLIENT_ID,
            clientSecret: process.env.GITHUB_CLIENT_SECRET,
          }),
        ]
      : []),
  ],
  callbacks: {
    signIn: async ({ user, account, profile }) => {
      // Credentials users are already validated and exist in the DB.
      if (!account || !OAUTH.has(account.provider)) return true;
      if (!user.email) return "/login?error=NoEmail";

      // OAuth sign-in has no password; find-or-create the account by email
      // so the same person can use any method for the same portfolios.
      const githubLogin = account.provider === "github" ? (profile as { login?: string } | undefined)?.login : undefined;
      // Accounts are linked by email, so only accept an address the provider
      // confirms is verified — otherwise someone could claim another person's account.
      const verified =
        account.provider === "google"
          ? (profile as { email_verified?: boolean } | undefined)?.email_verified === true
          : await githubEmailVerified(account.access_token, user.email);
      if (!verified) return "/login?error=UnverifiedEmail";
      await prisma.user.upsert({
        where: { email: user.email },
        update: { ...(githubLogin ? { githubLogin } : {}), emailVerifiedAt: new Date() },
        create: { email: user.email, name: user.name ?? undefined, githubLogin, emailVerifiedAt: new Date() },
      });
      return true;
    },
    jwt: async ({ token, user, account }) => {
      if (account && OAUTH.has(account.provider) && user?.email) {
        const dbUser = await prisma.user.findUnique({ where: { email: user.email } });
        if (dbUser) token.id = dbUser.id;
      } else if (user) {
        token.id = user.id;
      }
      return token;
    },
    session: async ({ session, token }) => {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
      }
      return session;
    },
  },
});

async function githubEmailVerified(token: string | undefined, email: string): Promise<boolean> {
  if (!token) return false;
  const res = await fetch("https://api.github.com/user/emails", {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "portfolio-os" },
  }).catch(() => null);
  if (!res?.ok) return false;
  const emails = (await res.json()) as { email: string; verified: boolean }[];
  return emails.some((e) => e.verified && e.email.toLowerCase() === email.toLowerCase());
}

export const isGoogleAuthEnabled = googleEnabled;
export const isGitHubAuthEnabled = githubEnabled;

/** The signed-in user's id, or null. */
export async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return (session?.user as { id?: string } | undefined)?.id ?? null;
}
