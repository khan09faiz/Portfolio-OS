import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { THEMES } from "@/lib/themes";
import OnboardingLoader from "@/components/onboarding/loader";

export default async function NewPortfolioPage({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const { template } = await searchParams;
  const initialTheme = THEMES.some((t) => t.id === template) ? template : undefined;
  const here = `/dashboard/new${initialTheme ? `?template=${initialTheme}` : ""}`;

  const userId = await currentUserId();
  // New visitors who picked a template sign up first, then land right back here.
  if (!userId) redirect(`/signup?next=${encodeURIComponent(here)}`);
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
  if (!user) redirect(`/login?next=${encodeURIComponent(here)}`);
  return <OnboardingLoader accountName={user.name ?? ""} accountEmail={user.email} initialTheme={initialTheme} />;
}
