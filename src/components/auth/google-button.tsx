"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function GitHubButton({ next = "/dashboard" }: { next?: string }) {
  return (
    <Button type="button" variant="outline" className="w-full" onClick={() => signIn("github", { callbackUrl: next })}>
      Continue with GitHub
    </Button>
  );
}

export default function GoogleButton({ next = "/dashboard" }: { next?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      className="w-full"
      onClick={() => signIn("google", { callbackUrl: next })}
    >
      Continue with Google
    </Button>
  );
}
