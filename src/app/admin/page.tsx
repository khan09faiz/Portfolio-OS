import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import { authorName, parseDesign } from "@/lib/community/designs";
import { deleteDesignAsAdmin, dismissReports, hideDesign, removeDesign, restoreDesign } from "@/lib/community/admin-actions";
import { Card } from "@/components/ui/card";
import AppHeader, { PageHeading } from "@/components/site/app-header";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";
import ConfirmButton from "@/components/admin/confirm-button";

export const metadata: Metadata = { title: "Admin | Portfolio OS", robots: { index: false } };

const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const withReports = {
  author: { select: { name: true, email: true } },
  reports: { orderBy: { createdAt: "desc" as const }, include: { user: { select: { name: true } } } },
};

const loadByStatus = (status: string) =>
  prisma.communityDesign.findMany({ where: { status }, orderBy: { updatedAt: "asc" }, include: withReports });
type Row = Awaited<ReturnType<typeof loadByStatus>>[number];

function DesignRow({ d, children }: { d: Row; children: React.ReactNode }) {
  return (
  <Card className="flex flex-col gap-5 p-4 md:flex-row">
    <div className="relative w-full shrink-0 overflow-hidden rounded-xl border border-neutral-200 md:w-56">
      <ThemeThumbnail profile={SAMPLE_PROFILE} design={parseDesign(d.design)} className="aspect-[4/3]" />
      <Link href={`/community/${d.slug}`} aria-label={`Open ${d.name}`} className="absolute inset-0" />
    </div>
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <Link href={`/community/${d.slug}`} className="font-medium text-neutral-900 hover:underline">{d.name}</Link>
        <span className="text-xs text-neutral-500">by {authorName(d.author.name)} ({d.author.email}), shared {fmt(d.createdAt)}</span>
      </div>
      {d.description && <p className="mt-1 text-sm text-neutral-600">{d.description}</p>}
      {d.moderationNote && <p className="mt-1 text-sm text-neutral-700">Removal reason: {d.moderationNote}</p>}
      {d.reports.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium text-neutral-700">{d.reports.length} report{d.reports.length === 1 ? "" : "s"}</p>
          <ul className="mt-1 space-y-1 text-sm text-neutral-700">
            {d.reports.map((r) => (
              <li key={r.id}>“{r.reason}” <span className="text-xs text-neutral-500">from {authorName(r.user.name)}, {fmt(r.createdAt)}</span></li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-end gap-2">{children}</div>
    </div>
  </Card>
  );
}

function RemoveForm({ id }: { id: string }) {
  return (
  <form action={removeDesign} className="flex flex-wrap items-end gap-2">
    <input type="hidden" name="designId" value={id} />
    <label className="text-xs text-neutral-600">
      Reason the author will see
      <input name="note" maxLength={200} placeholder="e.g. copied from another member" className="mt-1 block h-8 w-64 rounded-lg border border-neutral-300 bg-white px-2 text-sm text-neutral-900" />
    </label>
    <ConfirmButton variant="outline">Remove</ConfirmButton>
  </form>
  );
}
function Simple({ action, id, label, variant, confirm }: { action: (f: FormData) => Promise<void>; id: string; label: string; variant?: "primary" | "outline" | "danger" | "ghost"; confirm?: string }) {
  return (
  <form action={action}>
    <input type="hidden" name="designId" value={id} />
    <ConfirmButton variant={variant} confirm={confirm}>{label}</ConfirmButton>
  </form>
  );
}


export default async function AdminPage() {
  const userId = await currentUserId();
  if (!userId || !(await isAdmin(userId))) notFound();

  const [hidden, reported, removed, stats] = await Promise.all([
    loadByStatus("hidden"),
    prisma.communityDesign.findMany({ where: { status: "published", reportCount: { gt: 0 } }, orderBy: { reportCount: "desc" }, include: withReports }),
    prisma.communityDesign.findMany({ where: { status: "removed" }, orderBy: { moderatedAt: "desc" }, take: 50, include: withReports }),
    Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { emailVerifiedAt: { not: null } } }),
      prisma.portfolio.count(),
      prisma.portfolio.count({ where: { status: "published" } }),
      prisma.communityDesign.count({ where: { status: "published" } }),
      prisma.designAcquisition.count(),
    ]),
  ]);
  const [users, verified, portfolios, live, designs, gets] = stats;

  return (
    <div className="min-h-screen bg-neutral-50">
      <AppHeader userId={userId} />
      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
        <PageHeading crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Admin" }]} title="Admin" description="Moderate community designs and keep an eye on the site." />

        <dl className="grid grid-cols-2 gap-4 md:grid-cols-6">
          {[
            ["Accounts", users],
            ["Verified", verified],
            ["Portfolios", portfolios],
            ["Live sites", live],
            ["Public designs", designs],
            ["Designs used", gets],
          ].map(([k, v]) => (
            <Card key={k} className="p-4">
              <dt className="text-xs text-neutral-500">{k}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-neutral-900">{v}</dd>
            </Card>
          ))}
        </dl>

        <section aria-labelledby="queue-h">
          <h2 id="queue-h" className="text-lg font-semibold text-neutral-900">Waiting for review <span className="font-normal text-neutral-500">({hidden.length})</span></h2>
          <p className="text-sm text-neutral-600">Hidden automatically after 3 reports, or hidden by a moderator. Restore it, or remove it for good.</p>
          <div className="mt-4 space-y-4">
            {hidden.length === 0 ? (
              <p className="rounded-xl border border-dashed border-neutral-300 px-4 py-6 text-center text-sm text-neutral-500">Nothing to review.</p>
            ) : (
              hidden.map((d) => (
                <DesignRow key={d.id} d={d}>
                  <Simple action={restoreDesign} id={d.id} label="Restore" variant="primary" />
                  <RemoveForm id={d.id} />
                  <Simple action={deleteDesignAsAdmin} id={d.id} label="Delete" variant="danger" confirm={`Delete “${d.name}” permanently? This can't be undone.`} />
                </DesignRow>
              ))
            )}
          </div>
        </section>

        <section aria-labelledby="reported-h">
          <h2 id="reported-h" className="text-lg font-semibold text-neutral-900">Reported, still public <span className="font-normal text-neutral-500">({reported.length})</span></h2>
          <p className="text-sm text-neutral-600">Fewer than 3 reports so far. Hide one now if it&apos;s clearly a problem.</p>
          <div className="mt-4 space-y-4">
            {reported.length === 0 ? (
              <p className="rounded-xl border border-dashed border-neutral-300 px-4 py-6 text-center text-sm text-neutral-500">No open reports.</p>
            ) : (
              reported.map((d) => (
                <DesignRow key={d.id} d={d}>
                  <Simple action={dismissReports} id={d.id} label="Dismiss reports" />
                  <Simple action={hideDesign} id={d.id} label="Hide now" />
                  <RemoveForm id={d.id} />
                </DesignRow>
              ))
            )}
          </div>
        </section>

        <section aria-labelledby="removed-h">
          <h2 id="removed-h" className="text-lg font-semibold text-neutral-900">Removed <span className="font-normal text-neutral-500">({removed.length})</span></h2>
          <p className="text-sm text-neutral-600">Taken down by a moderator. The author can still see them, with your reason.</p>
          <div className="mt-4 space-y-4">
            {removed.length === 0 ? (
              <p className="rounded-xl border border-dashed border-neutral-300 px-4 py-6 text-center text-sm text-neutral-500">Nothing removed.</p>
            ) : (
              removed.map((d) => (
                <DesignRow key={d.id} d={d}>
                  <Simple action={restoreDesign} id={d.id} label="Restore" />
                  <Simple action={deleteDesignAsAdmin} id={d.id} label="Delete" variant="danger" confirm={`Delete “${d.name}” permanently? This can't be undone.`} />
                </DesignRow>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
