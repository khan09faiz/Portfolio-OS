import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getTheme } from "@/lib/themes";
import DashboardActions from "@/components/dashboard/dashboard-actions";
import ThemeToggle from "@/components/ui/theme-toggle";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";
import { hasUnpublishedChanges } from "@/lib/snapshot";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userId = (session.user as { id: string }).id;
  const portfolios = await prisma.portfolio.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { views: true } } },
  });

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <span className="whitespace-nowrap text-lg font-semibold tracking-tight">Portfolio OS</span>
          <div className="flex items-center gap-3">
            <Link href="/settings" className="text-sm text-neutral-600 hover:text-neutral-900">
              Settings
            </Link>
            <ThemeToggle />
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <Button variant="ghost" size="sm" type="submit" className="whitespace-nowrap">
                Log out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-neutral-900">Your portfolios</h1>
            <p className="mt-1 text-sm text-neutral-600">
              Signed in as <span className="break-all">{session.user.email}</span>
            </p>
          </div>
          <Link href="/dashboard/new" className={buttonClass({ className: "whitespace-nowrap" })}>+ New portfolio</Link>
        </div>

        {portfolios.length === 0 ? (
          <Card className="mt-10 flex flex-col items-center justify-center gap-3 p-16 text-center">
            <h2 className="text-lg font-medium text-neutral-900">No portfolios yet</h2>
            <p className="max-w-sm text-sm text-neutral-600">
              Upload your resume or enter your details manually to create your first portfolio.
            </p>
            <Link href="/dashboard/new" className={buttonClass({ className: "mt-2" })}>Create my portfolio</Link>
          </Card>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {portfolios.map((p) => {
              const theme = getTheme(p.themeId);
              return (
                <Card key={p.id} className="flex flex-col overflow-hidden">
                  <div className="relative">
                    <ThemeThumbnail
                      profile={JSON.parse(p.content)}
                      design={JSON.parse(p.designSettings)}
                      className="aspect-[16/9] border-b border-neutral-200"
                    />
                    <Link
                      href={`/portfolio/${p.id}/edit`}
                      aria-label={`Edit ${p.title}`}
                      className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-neutral-900"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-medium text-neutral-900">{p.title}</h3>
                      <span
                        className={
                          "rounded-full px-2 py-0.5 text-xs font-medium " +
                          (p.status === "published"
                            ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400"
                            : "bg-neutral-100 text-neutral-600")
                        }
                      >
                        {p.status}
                      </span>
                      {hasUnpublishedChanges(p) && (
                        <span className="whitespace-nowrap text-xs text-amber-700 dark:text-amber-400">
                          Unpublished changes
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">
                      {theme.name} theme · {p._count.views} view{p._count.views === 1 ? "" : "s"}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link href={`/portfolio/${p.id}/edit`} className={buttonClass({ variant: "outline", size: "sm" })}>Edit</Link>
                      {p.status === "published" && (
                        <Link href={`/u/${p.slug}`} target="_blank" className={buttonClass({ variant: "outline", size: "sm" })}>View</Link>
                      )}
                      <Link href={`/portfolio/${p.id}/analytics`} className={buttonClass({ variant: "outline", size: "sm" })}>Analytics</Link>
                    </div>
                    <div className="mt-auto pt-4">
                      <DashboardActions portfolioId={p.id} />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
