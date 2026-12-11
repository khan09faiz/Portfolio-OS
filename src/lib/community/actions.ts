"use server";

import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeDesign } from "@/lib/types";
import { PAYMENTS_ENABLED } from "@/lib/community/payments";
import {
  HIDE_AFTER_REPORTS,
  MAX_DESIGNS_PER_USER,
  cleanTags,
  cleanText,
  hasLink,
  parseDesign,
  sanitizeDesign,
  uniqueDesignSlug,
} from "@/lib/community/designs";

export type ActionState = { error?: string; ok?: string } | null;

async function requireUser(next: string) {
  const userId = await currentUserId();
  if (!userId) redirect(`/login?next=${encodeURIComponent(next)}`);
  return userId;
}

/** Share the design (never the content) of one of your own portfolios. */
export async function publishDesign(_prev: ActionState, form: FormData): Promise<ActionState> {
  const userId = await requireUser("/community/publish");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { emailVerifiedAt: true } });
  if (!user?.emailVerifiedAt) {
    return { error: "Verify your email first (you'll be asked when you first deploy your site). It keeps spam out of the community." };
  }

  const portfolio = await prisma.portfolio.findUnique({ where: { id: String(form.get("portfolioId") ?? "") } });
  if (!portfolio || portfolio.userId !== userId) return { error: "Pick one of your portfolios." };

  const name = cleanText(form.get("name"), 50);
  const description = cleanText(form.get("description"), 280);
  const tags = cleanTags(form.get("tags"));
  if (name.length < 3) return { error: "Give your design a name (at least 3 characters)." };
  if (hasLink(name) || hasLink(description)) return { error: "Names and descriptions can't contain links." };

  const count = await prisma.communityDesign.count({ where: { authorId: userId } });
  if (count >= MAX_DESIGNS_PER_USER) return { error: `You can share up to ${MAX_DESIGNS_PER_USER} designs. Remove one to share another.` };

  const design = sanitizeDesign(normalizeDesign(JSON.parse(portfolio.designSettings)));
  if (!design) return { error: "That portfolio's design couldn't be read. Open it in the editor and try again." };

  const duplicate = await prisma.communityDesign.findFirst({ where: { authorId: userId, design: JSON.stringify(design) }, select: { slug: true } });
  if (duplicate) return { error: "You've already shared this exact design. Change something in the editor's Design tab first." };

  const created = await prisma.communityDesign.create({
    data: {
      slug: await uniqueDesignSlug(name),
      authorId: userId,
      name,
      description,
      tags: tags.join(","),
      design: JSON.stringify(design),
      themeId: design.themeId,
      // Free until payments are switched on; sellers can't set a price before then.
      priceCents: 0,
    },
  });
  revalidatePath("/community");
  redirect(`/community/${created.slug}?shared=1`);
}

export async function updateDesign(_prev: ActionState, form: FormData): Promise<ActionState> {
  const userId = await requireUser("/community/mine");
  const design = await prisma.communityDesign.findUnique({ where: { id: String(form.get("designId") ?? "") } });
  if (!design || design.authorId !== userId) return { error: "Design not found." };
  const name = cleanText(form.get("name"), 50);
  const description = cleanText(form.get("description"), 280);
  if (name.length < 3) return { error: "Give your design a name (at least 3 characters)." };
  if (hasLink(name) || hasLink(description)) return { error: "Names and descriptions can't contain links." };
  await prisma.communityDesign.update({
    where: { id: design.id },
    data: { name, description, tags: cleanTags(form.get("tags")).join(",") },
  });
  refresh();
  return { ok: "Saved." };
}

export async function deleteDesign(designId: string): Promise<void> {
  const userId = await requireUser("/community/mine");
  const design = await prisma.communityDesign.findUnique({ where: { id: designId }, select: { authorId: true } });
  if (!design || design.authorId !== userId) return;
  // People who already got it keep the look on their portfolios: it was copied when they applied it.
  await prisma.communityDesign.delete({ where: { id: designId } });
  revalidatePath("/community");
  refresh();
}

/** Add a design to your library (free now; paid designs go through checkout later). */
export async function getDesign(designId: string): Promise<ActionState> {
  const design = await prisma.communityDesign.findUnique({ where: { id: designId } });
  if (!design || design.status !== "published") return { error: "This design isn't available." };
  const userId = await requireUser(`/community/${design.slug}`);
  if (design.authorId === userId) return { ok: "This is your design. It's already yours to use." };
  if (design.priceCents > 0 && !PAYMENTS_ENABLED) return { error: "Paid designs aren't open yet." };

  const existing = await prisma.designAcquisition.findUnique({ where: { userId_designId: { userId, designId } } });
  if (!existing) {
    await prisma.$transaction([
      prisma.designAcquisition.create({ data: { userId, designId, pricePaidCents: 0 } }),
      prisma.communityDesign.update({ where: { id: designId }, data: { getCount: { increment: 1 } } }),
    ]);
  }
  refresh();
  return { ok: "Added to your designs." };
}

/** Copy a design you own (or got) onto one of your portfolios. Content is untouched. */
export async function applyDesign(designId: string, portfolioId: string): Promise<ActionState> {
  const design = await prisma.communityDesign.findUnique({ where: { id: designId } });
  if (!design) return { error: "This design isn't available any more." };
  const userId = await requireUser(`/community/${design.slug}`);
  const owns =
    design.authorId === userId ||
    Boolean(await prisma.designAcquisition.findUnique({ where: { userId_designId: { userId, designId } }, select: { id: true } }));
  if (!owns) return { error: "Get this design first." };
  const portfolio = await prisma.portfolio.findUnique({ where: { id: portfolioId }, select: { userId: true } });
  if (!portfolio || portfolio.userId !== userId) return { error: "Pick one of your portfolios." };

  await prisma.portfolio.update({ where: { id: portfolioId }, data: { designSettings: JSON.stringify(parseDesign(design.design)), themeId: design.themeId } });
  redirect(`/portfolio/${portfolioId}/edit?applied=${encodeURIComponent(design.name)}`);
}

export async function reviewDesign(_prev: ActionState, form: FormData): Promise<ActionState> {
  const designId = String(form.get("designId") ?? "");
  const design = await prisma.communityDesign.findUnique({ where: { id: designId } });
  if (!design) return { error: "Design not found." };
  const userId = await requireUser(`/community/${design.slug}`);
  if (design.authorId === userId) return { error: "You can't rate your own design." };
  const got = await prisma.designAcquisition.findUnique({ where: { userId_designId: { userId, designId } }, select: { id: true } });
  if (!got) return { error: "Get the design before rating it, so ratings come from people who used it." };

  const rating = Math.round(Number(form.get("rating")));
  if (!(rating >= 1 && rating <= 5)) return { error: "Pick 1 to 5 stars." };
  const comment = cleanText(form.get("comment"), 400);
  if (hasLink(comment)) return { error: "Reviews can't contain links." };

  const before = await prisma.designReview.findUnique({ where: { userId_designId: { userId, designId } } });
  await prisma.$transaction([
    prisma.designReview.upsert({
      where: { userId_designId: { userId, designId } },
      create: { userId, designId, rating, comment },
      update: { rating, comment },
    }),
    prisma.communityDesign.update({
      where: { id: designId },
      data: before ? { ratingSum: { increment: rating - before.rating } } : { ratingSum: { increment: rating }, ratingCount: { increment: 1 } },
    }),
  ]);
  refresh();
  return { ok: before ? "Review updated." : "Thanks for the review." };
}

export async function reportDesign(_prev: ActionState, form: FormData): Promise<ActionState> {
  const designId = String(form.get("designId") ?? "");
  const design = await prisma.communityDesign.findUnique({ where: { id: designId } });
  if (!design) return { error: "Design not found." };
  const userId = await requireUser(`/community/${design.slug}`);
  if (design.authorId === userId) return { error: "You can delete your own design instead." };
  const reason = cleanText(form.get("reason"), 200) || "No reason given";
  const already = await prisma.designReport.findUnique({ where: { userId_designId: { userId, designId } } });
  if (already) return { ok: "You've already reported this. Thanks." };
  const updated = await prisma.$transaction(async (tx) => {
    await tx.designReport.create({ data: { userId, designId, reason } });
    return tx.communityDesign.update({ where: { id: designId }, data: { reportCount: { increment: 1 } } });
  });
  if (updated.reportCount >= HIDE_AFTER_REPORTS) {
    await prisma.communityDesign.update({ where: { id: designId }, data: { status: "hidden" } });
  }
  revalidatePath("/community");
  return { ok: "Thanks. We'll take a look." };
}
