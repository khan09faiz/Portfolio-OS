import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getTheme } from "@/lib/themes";
import DashboardActions from "@/components/dashboard/dashboard-actions";
import ThemeToggle from "@/components/ui/theme-toggle";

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
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <span className="text-lg font-semibold tracking-tight">Portfolio OS</span>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <Button variant="ghost" size="sm" type="submit">
                Log out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-neutral-900">Your portfolios</h1>
            <p className="mt-1 text-sm text-neutral-600">
              Signed in as {session.user.email}
            </p>
          </div>
          <Link href="/dashboard/new">
            <Button>+ New portfolio</Button>
          </Link>
        </div>

        {portfolios.length === 0 ? (
          <Card className="mt-10 flex flex-col items-center justify-center gap-3 p-16 text-center">
            <h2 className="text-lg font-medium text-neutral-900">No portfolios yet</h2>
            <p className="max-w-sm text-sm text-neutral-600">
              Upload your resume or enter your details manually to create your first portfolio.
            </p>
            <Link href="/dashboard/new">
              <Button className="mt-2">Create my portfolio</Button>
            </Link>
          </Card>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
            {portfolios.map((p) => {
              const theme = getTheme(p.themeId);
              return (
                <Card key={p.id} className="flex flex-col overflow-hidden">
                  <div
                    className="flex h-24 items-center gap-1.5 px-5"
                    style={{ background: theme.palette[0] }}
                  >
                    {theme.palette.map((c) => (
                      <span key={c} className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                    ))}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-neutral-900">{p.title}</h3>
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
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">
                      {theme.name} theme · {p._count.views} view{p._count.views === 1 ? "" : "s"}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link href={`/portfolio/${p.id}/edit`}>
                        <Button size="sm" variant="outline">Edit</Button>
                      </Link>
                      {p.status === "published" && (
                        <Link href={`/u/${p.slug}`} target="_blank">
                          <Button size="sm" variant="outline">View</Button>
                        </Link>
                      )}
                      <Link href={`/portfolio/${p.id}/analytics`}>
                        <Button size="sm" variant="outline">Analytics</Button>
                      </Link>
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
