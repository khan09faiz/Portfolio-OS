import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import Logo from "@/components/site/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-neutral-50">
      <header className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6"><Logo /></header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center px-4 pb-24 sm:px-6">
        <p className="font-display text-6xl text-brand">404</p>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-neutral-900">We couldn&apos;t find that page</h1>
        <p className="mt-2 text-neutral-600">
          The link may be old, or the portfolio may have been taken offline by its owner.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/dashboard" className={buttonClass()}>Go to my dashboard</Link>
          <Link href="/" className={buttonClass({ variant: "outline" })}>Home</Link>
          <Link href="/help" className={buttonClass({ variant: "ghost" })}>Help center</Link>
        </div>
      </main>
    </div>
  );
}
