import { isGitHubAuthEnabled, isGoogleAuthEnabled } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import LoginForm from "@/components/auth/login-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <LoginForm googleEnabled={isGoogleAuthEnabled} githubEnabled={isGitHubAuthEnabled} next={safeNext(next)} />;
}
