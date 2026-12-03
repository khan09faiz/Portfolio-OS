import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ThemeToggle from "@/components/ui/theme-toggle";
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
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-4 px-6">
          <Link href="/dashboard" className="text-sm text-neutral-500 hover:text-neutral-900">
            ← Dashboard
          </Link>
          <h1 className="text-lg font-semibold">Account settings</h1>
          <ThemeToggle className="ml-auto" />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-10">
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
