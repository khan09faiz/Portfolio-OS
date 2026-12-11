import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTheme } from "@/lib/themes";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import { authorName, avg, parseDesign } from "@/lib/community/designs";
import { formatPrice } from "@/lib/community/payments";
import { buttonClass } from "@/components/ui/button";
import AppHeader from "@/components/site/app-header";
import MarketingHeader from "@/components/site/marketing-header";
import MarketingFooter from "@/components/site/marketing-footer";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";
import { Stars } from "@/components/community/design-card";
import { GetPanel, ReportForm, ReviewForm } from "@/components/community/design-actions";

async function load(slug: string) {
  return prisma.communityDesign.findUnique({
    where: { slug },
    include: {
      author: { select: { name: true } },
      reviews: { orderBy: { updatedAt: "desc" }, take: 30, include: { user: { select: { name: true } } } },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const design = await load((await params).slug);
  if (!design || design.status !== "published") return { title: "Design not found | Portfolio OS" };
  return { title: `${design.name}: community portfolio design | Portfolio OS`, description: design.description || undefined };
}

export default async function DesignPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ shared?: string }> }) {
  const { slug } = await params;
  const { shared } = await searchParams;
  const design = await load(slug);
  const userId = await currentUserId().catch(() => null);
  if (!design || (design.status !== "published" && design.authorId !== userId)) notFound();

  const settings = parseDesign(design.design);
  const isAuthor = userId === design.authorId;
  const [acquired, portfolios] = userId
    ? await Promise.all([
        prisma.designAcquisition.findUnique({ where: { userId_designId: { userId, designId: design.id } }, select: { id: true } }),
        prisma.portfolio.findMany({ where: { userId }, orderBy: { updatedAt: "desc" }, select: { id: true, title: true, status: true } }),
      ])
    : [null, []];
  const myReview = userId ? design.reviews.find((r) => r.userId === userId) : undefined;
  const others = design.reviews.filter((r) => r.userId !== userId && (r.comment || r.rating));
  const theme = getTheme(settings.themeId);
  const tags = design.tags.split(",").filter(Boolean);
  const facts = [
    { k: "Based on", v: theme.name },
    { k: "Font", v: settings.fontFamily },
    { k: "Appearance", v: settings.mode === "dark" ? "Dark" : "Light" },
    { k: "Hidden sections", v: settings.hiddenSections.length ? settings.hiddenSections.join(", ") : "None" },
    { k: "Shared", v: design.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      {userId ? <AppHeader userId={userId} active="community" /> : <MarketingHeader active="community" />}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-sm text-neutral-500">
          <Link href="/community" className="hover:text-neutral-900">Community</Link>
          <span aria-hidden className="mx-1.5 text-neutral-300">/</span>
          <span aria-current="page" className="text-neutral-700">{design.name}</span>
        </nav>

        {shared && isAuthor && (
          <div role="status" className="mt-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
            Your design is live in the community. Share the link, or manage it from <Link href="/community/mine" className="font-medium underline">My designs</Link>.
          </div>
        )}
        {design.status !== "published" && (
          <div role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
            {design.status === "removed"
              ? <>A moderator removed this design from the community. Reason: {design.moderationNote || "it didn't meet the community guidelines"}. Only you can see this page.</>
              : "This design is hidden while reports about it are reviewed. Only you can see this page."}
          </div>
        )}

        <div className="mt-5 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-sm">
              <ThemeThumbnail profile={SAMPLE_PROFILE} design={settings} className="aspect-[16/11]" />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="text-neutral-500">Shown with sample content. On your portfolio it shows your details.</p>
              <Link href={`/community/${design.slug}/preview`} className="font-medium text-brand hover:underline">Open full preview</Link>
            </div>

            <section aria-labelledby="reviews" className="mt-12">
              <h2 id="reviews" className="text-lg font-semibold text-neutral-900">Reviews</h2>
              <Stars value={avg(design)} count={design.ratingCount} className="mt-1 block text-sm text-neutral-600" />
              <div className="mt-5 space-y-6">
                {userId && !isAuthor && acquired && <ReviewForm designId={design.id} existing={myReview ? { rating: myReview.rating, comment: myReview.comment } : null} />}
                {userId && !isAuthor && !acquired && <p className="text-sm text-neutral-500">Get this design to rate it. Ratings only come from people who used it.</p>}
                {others.length === 0 ? (
                  <p className="text-sm text-neutral-500">No reviews yet.</p>
                ) : (
                  <ul className="divide-y divide-neutral-200">
                    {others.map((r) => (
                      <li key={r.id} className="py-4">
                        <p className="text-sm">
                          <span aria-label={`${r.rating} out of 5`} className="text-amber-500">{"★".repeat(r.rating)}<span className="text-neutral-300">{"★".repeat(5 - r.rating)}</span></span>
                          <span className="ml-2 font-medium text-neutral-900">{authorName(r.user.name)}</span>
                          <span className="ml-2 text-neutral-500">{r.updatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                        </p>
                        {r.comment && <p className="mt-1 text-sm text-neutral-700">{r.comment}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">{design.name}</h1>
            <p className="mt-1 text-sm text-neutral-600">by {authorName(design.author.name)}</p>
            <div className="mt-3 flex items-center gap-3">
              <span className="text-2xl font-semibold text-neutral-900">{formatPrice(design.priceCents, design.currency)}</span>
              <Stars value={avg(design)} count={design.ratingCount} />
              <span className="text-xs text-neutral-500">{design.getCount} {design.getCount === 1 ? "use" : "uses"}</span>
            </div>
            {design.description && <p className="mt-4 text-[15px] leading-relaxed text-neutral-700">{design.description}</p>}
            {tags.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <li key={t}><Link href={`/community?q=${encodeURIComponent(t)}`} className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-700 hover:bg-neutral-200">#{t}</Link></li>
                ))}
              </ul>
            )}

            <div id="get" className="mt-6 scroll-mt-24 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <GetPanel
                designId={design.id}
                slug={design.slug}
                priceLabel={formatPrice(design.priceCents, design.currency)}
                signedIn={Boolean(userId)}
                isAuthor={isAuthor}
                owned={Boolean(acquired)}
                portfolios={portfolios.map((p) => ({ id: p.id, title: p.title, live: p.status === "published" }))}
              />
            </div>

            <dl className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200 text-sm">
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-neutral-500">Colours</dt>
                <dd className="flex gap-1.5">
                  <span className="h-4 w-4 rounded-full ring-1 ring-neutral-300" style={{ background: settings.accentColor }} title={`Accent ${settings.accentColor}`} />
                  {settings.backgroundColor && <span className="h-4 w-4 rounded-full ring-1 ring-neutral-300" style={{ background: settings.backgroundColor }} title={`Background ${settings.backgroundColor}`} />}
                </dd>
              </div>
              {facts.map((f) => (
                <div key={f.k} className="flex justify-between gap-3 py-2.5">
                  <dt className="text-neutral-500">{f.k}</dt>
                  <dd className="text-right capitalize text-neutral-800">{f.v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 flex items-center justify-between">
              {isAuthor ? <Link href="/community/mine" className={buttonClass({ variant: "outline", size: "sm" })}>Manage my designs</Link> : userId ? <ReportForm designId={design.id} /> : <span />}
            </div>
          </aside>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
