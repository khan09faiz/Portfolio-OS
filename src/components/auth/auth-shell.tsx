import { Card } from "@/components/ui/card";
import ThemeToggle from "@/components/ui/theme-toggle";

export default function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-neutral-50 px-6">
      <ThemeToggle className="absolute right-6 top-6" />
      <Card className="w-full max-w-sm p-8">
        <h1 className="text-xl font-semibold text-neutral-900">{title}</h1>
        {children}
      </Card>
    </div>
  );
}
