import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AppHeader, { PageHeading } from "@/components/site/app-header";
import SettingsForm from "@/components/settings/settings-form";

export default async function SettingsPage() {
  const userId = await currentUserId();
  if (!userId) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { uploadedFiles: { orderBy: { createdAt: "desc" } } },
  });
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-neutral-50">
      <AppHeader userId={userId} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <PageHeading crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Account settings" }]} title="Account settings" description="Your name, password, uploaded files and account." />
        <div className="mt-6" />
        <SettingsForm
          email={user.email}
          initialName={user.name ?? ""}
          hasPassword={Boolean(user.passwordHash)}
          files={user.uploadedFiles.map((f) => ({
            id: f.id,
            fileName: f.fileName,
            uploaded: f.createdAt.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" }),
          }))}
        />
      </main>
    </div>
  );
}
