"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import GoogleButton, { GitHubButton } from "@/components/auth/google-button";
import ThemeToggle from "@/components/ui/theme-toggle";
import Logo from "@/components/site/logo";

export default function SignupForm({ googleEnabled, githubEnabled = false, next = "/dashboard" }: { googleEnabled: boolean; githubEnabled?: boolean; next?: string }) {
  const oauth = googleEnabled || githubEnabled;
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Something went wrong.");
      setLoading(false);
      return;
    }

    const result = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (result?.error) {
      setError("Account created, but login failed. Try logging in.");
      return;
    }
    router.push(next);
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-6 py-24">
      <Logo className="absolute left-6 top-6" />
      <ThemeToggle className="absolute right-6 top-6" />
      <Card className="w-full max-w-sm p-8">
        <h1 className="text-xl font-semibold text-neutral-900">Create your account</h1>

        {oauth && (
          <div className="mt-6">
            <div className="space-y-2">
              {googleEnabled && <GoogleButton next={next} />}
              {githubEnabled && <GitHubButton next={next} />}
            </div>
            <div className="my-4 flex items-center gap-3 text-xs text-neutral-400">
              <span className="h-px flex-1 bg-neutral-200" />
              OR
              <span className="h-px flex-1 bg-neutral-200" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className={oauth ? "space-y-4" : "mt-6 space-y-4"}>
          <div>
            <Label htmlFor="name">Full name</Label>
            <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating account…" : "Create my portfolio"}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-neutral-600">
          Already have an account?{" "}
          <Link href={next === "/dashboard" ? "/login" : `/login?next=${encodeURIComponent(next)}`} className="font-medium text-neutral-900">
            Log in
          </Link>
        </p>
      </Card>
      <Link href="/" className="mt-6 text-sm text-neutral-500 hover:text-neutral-900">Back to Portfolio OS home</Link>
    </div>
  );
}
