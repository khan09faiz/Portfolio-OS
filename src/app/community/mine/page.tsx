import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import { avg, parseDesign } from "@/lib/community/designs";
import { formatPrice } from "@/lib/community/payments";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import AppHeader, { PageHeading } from "@/components/site/app-header";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";
import DesignCard, { Stars } from "@/components/community/design-card";
import ManageDesign from "@/components/community/manage-design";

export const metadata: Metadata = { title: "My designs | Portfolio OS" };

export default async function MyDesignsPage() {
  const userId = await currentUserId();
  if (!userId) redirect("/login?next=/community/mine");

  const [mine, got] = await Promise.all([
    prisma.communityDesign.findMany({ where: { authorId: userId }, orderBy: { createdAt: "desc" } }),
    prisma.designAcquisition.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { design: { include: { author: { select: { name: true } } } } },
    }),
  ]);
  const totalUses = mine.reduce((n, d) => n + d.getCount, 0);

  return (
    <div className="min-h-screen bg-neutral-50">
      <AppHeader userId={userId} active="community" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <PageHeading
          crumbs={[{ label: "Community", href: "/community" }, { label: "My designs" }]}
          title="My designs"
          description="Designs you've shared, and designs you've got from others."
          actions={<Link href="/community/publish" className={buttonClass({ size: "sm" })}>Share a design</Link>}
        />

        <dl className="mt-6 grid grid-cols-3 gap-4">
          {[
            { k: "Designs shared", v: String(mine.length) },
            { k: "Times used by others", v: String(totalUses) },
            { k: "Earned", v: "₹0", note: "Paid designs coming soon" },
          ].map((s) => (
            <Card key={s.k} className="p-4">
              <dt className="text-xs text-neutral-500">{s.k}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-neutral-900">{s.v}</dd>
              {s.note && <dd className="text-[11px] text-neutral-500">{s.note}</dd>}
            </Card>
          ))}
        </dl>

        <section aria-labelledby="shared-h" className="mt-10">
          <h2 id="shared-h" className="text-lg font-semibold text-neutral-900">Shared by you</h2>
          {mine.length === 0 ? (
            <Card className="mt-4 p-8 text-center">
              <p className="text-sm text-neutral-600">You haven&apos;t shared a design yet. Style a portfolio in the editor&apos;s Design tab, then share it here.</p>
              <Link href="/community/publish" className={buttonClass({ size: "sm", className: "mt-3" })}>Share a design</Link>
            </Card>
          ) : (
            <ul className="mt-4 space-y-4">
              {mine.map((d) => (
                <li key={d.id}>
                  <Card className="flex flex-col gap-5 p-4 sm:flex-row">
                    <div className="relative w-full shrink-0 overflow-hidden rounded-xl border border-neutral-200 sm:w-56">
                      <ThemeThumbnail profile={SAMPLE_PROFILE} design={parseDesign(d.design)} className="aspect-[4/3]" />
                      <Link href={`/community/${d.slug}`} aria-label={`Open ${d.name}`} className="absolute inset-0" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/community/${d.slug}`} className="font-medium text-neutral-900 hover:underline">{d.name}</Link>
                        {d.status !== "published" ? (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            {d.status === "removed" ? `Removed by a moderator: ${d.moderationNote || "didn't meet the guidelines"}` : "Hidden, waiting for review"}
                          </span>
                        ) : (
                          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-950 dark:text-green-400">In the community</span>
                        )}
                      </div>
                      {d.description && <p className="mt-1 line-clamp-2 text-sm text-neutral-600">{d.description}</p>}
                      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500">
                        <span>{d.getCount} {d.getCount === 1 ? "use" : "uses"}</span>
                        <Stars value={avg(d)} count={d.ratingCount} />
                        <span>{formatPrice(d.priceCents, d.currency)}</span>
                        <span>Shared {d.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                      </p>
                      <div className="mt-3">
                        <ManageDesign design={{ id: d.id, name: d.name, description: d.description, tags: d.tags }} />
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="got-h" className="mt-12">
          <h2 id="got-h" className="text-lg font-semibold text-neutral-900">Designs you got</h2>
          {got.length === 0 ? (
            <Card className="mt-4 p-8 text-center">
              <p className="text-sm text-neutral-600">Nothing yet. Browse the community and get a look you like.</p>
              <Link href="/community" className={buttonClass({ size: "sm", variant: "outline", className: "mt-3" })}>Browse community designs</Link>
            </Card>
          ) : (
            <div className="mt-4 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {got.map((g) => <DesignCard key={g.id} design={g.design} author={g.design.author.name} />)}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
