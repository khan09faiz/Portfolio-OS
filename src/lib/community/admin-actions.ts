"use server";

import { notFound } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { currentUserId } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { cleanText } from "@/lib/community/designs";

async function requireAdmin() {
  const userId = await currentUserId();
  // Same answer as a missing page: don't reveal that /admin exists.
  if (!(await isAdmin(userId))) notFound();
}

function done() {
  revalidatePath("/community");
  refresh();
}

/** Bring a design back and clear its reports (they've been reviewed). */
export async function restoreDesign(form: FormData) {
  await requireAdmin();
  const id = String(form.get("designId") ?? "");
  await prisma.$transaction([
    prisma.designReport.deleteMany({ where: { designId: id } }),
    prisma.communityDesign.update({ where: { id }, data: { status: "published", reportCount: 0, moderatedAt: new Date(), moderationNote: "" } }),
  ]);
  done();
}

/** Take a design down for good. The author still sees it, with the reason. */
export async function removeDesign(form: FormData) {
  await requireAdmin();
  const id = String(form.get("designId") ?? "");
  const note = cleanText(form.get("note"), 200) || "It didn't meet the community guidelines.";
  await prisma.communityDesign.update({ where: { id }, data: { status: "removed", moderatedAt: new Date(), moderationNote: note } });
  done();
}

/** Hide a design right away, before it reaches the automatic report limit. */
export async function hideDesign(form: FormData) {
  await requireAdmin();
  const id = String(form.get("designId") ?? "");
  await prisma.communityDesign.update({ where: { id }, data: { status: "hidden", moderatedAt: new Date() } });
  done();
}

/** Dismiss reports on a design that's still public, without changing it. */
export async function dismissReports(form: FormData) {
  await requireAdmin();
  const id = String(form.get("designId") ?? "");
  await prisma.$transaction([
    prisma.designReport.deleteMany({ where: { designId: id } }),
    prisma.communityDesign.update({ where: { id }, data: { reportCount: 0, moderatedAt: new Date() } }),
  ]);
  done();
}

/** Delete outright (spam). People who applied it keep the look on their portfolios. */
export async function deleteDesignAsAdmin(form: FormData) {
  await requireAdmin();
  await prisma.communityDesign.delete({ where: { id: String(form.get("designId") ?? "") } });
  done();
}
