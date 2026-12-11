import { isGitHubAuthEnabled, isGoogleAuthEnabled } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import SignupForm from "@/components/auth/signup-form";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <SignupForm googleEnabled={isGoogleAuthEnabled} githubEnabled={isGitHubAuthEnabled} next={safeNext(next)} />;
}
