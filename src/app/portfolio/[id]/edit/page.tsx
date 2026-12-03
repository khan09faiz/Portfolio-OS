import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import EditorShell from "@/components/editor/editor-shell";
import { appUrl } from "@/lib/app-url";
import type { DesignSettings, ProfileContent } from "@/lib/types";

export default async function EditPortfolioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  const portfolio = await prisma.portfolio.findUnique({ where: { id } });
  if (!portfolio || portfolio.userId !== (session.user as { id: string }).id) notFound();

  const content = JSON.parse(portfolio.content) as ProfileContent;
  const design = JSON.parse(portfolio.designSettings) as DesignSettings;

  return (
    <EditorShell
      portfolioId={portfolio.id}
      initialTitle={portfolio.title}
      initialSlug={portfolio.slug}
      initialStatus={portfolio.status}
      initialContent={content}
      initialDesign={design}
      initialCustomDomain={portfolio.customDomain}
      appOrigin={appUrl()}
    />
  );
}
