import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTheme } from "@/lib/themes";
import { normalizeDesign } from "@/lib/types";
import { MAX_DESIGNS_PER_USER } from "@/lib/community/designs";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import AppHeader, { PageHeading } from "@/components/site/app-header";
import PublishForm from "@/components/community/publish-form";

export const metadata: Metadata = { title: "Share a design | Portfolio OS" };

export default async function PublishDesignPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const userId = await currentUserId();
  if (!userId) redirect(`/login?next=${encodeURIComponent(`/community/publish${from ? `?from=${from}` : ""}`)}`);

  const [user, portfolios, shared] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { emailVerifiedAt: true } }),
    prisma.portfolio.findMany({ where: { userId }, orderBy: { updatedAt: "desc" }, select: { id: true, title: true, designSettings: true } }),
    prisma.communityDesign.count({ where: { authorId: userId } }),
  ]);
  const verified = Boolean(user?.emailVerifiedAt);
  const full = shared >= MAX_DESIGNS_PER_USER;

  return (
    <div className="min-h-screen bg-neutral-50">
      <AppHeader userId={userId} active="community" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <PageHeading
          crumbs={[{ label: "Community", href: "/community" }, { label: "Share a design" }]}
          title="Share your design"
          description="Turn a look you made into something anyone can use."
        />
        {!verified && (
          <p role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
            Verify your email before sharing. You&apos;ll be asked for a code the first time you deploy a site, or when you sign in with Google or GitHub.
          </p>
        )}
        {full && (
          <p role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
            You&apos;ve shared {MAX_DESIGNS_PER_USER} designs, the most allowed. <Link href="/community/mine" className="font-medium underline">Remove one</Link> to share another.
          </p>
        )}
        <Card className="mt-6 p-6 sm:p-8">
          {portfolios.length === 0 ? (
            <div className="py-8 text-center">
              <h2 className="text-lg font-medium text-neutral-900">Make a portfolio first</h2>
              <p className="mt-1 text-sm text-neutral-600">Designs come from a portfolio&apos;s Design tab. Create one, style it, then come back.</p>
              <Link href="/dashboard/new" className={buttonClass({ className: "mt-4" })}>Create a portfolio</Link>
            </div>
          ) : (
            <PublishForm
              initialId={from}
              canPublish={verified && !full}
              portfolios={portfolios.map((p) => {
                const design = normalizeDesign(JSON.parse(p.designSettings));
                return { id: p.id, title: p.title, design, themeName: getTheme(design.themeId).name };
              })}
            />
          )}
        </Card>
      </main>
    </div>
  );
}
