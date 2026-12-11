"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/ui/button";

/** A submit button that asks first (for actions that can't be undone) and shows progress. */
export default function ConfirmButton({
  children,
  confirm,
  variant = "outline",
}: {
  children: React.ReactNode;
  confirm?: string;
  variant?: "primary" | "outline" | "danger" | "ghost";
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={buttonClass({ variant, size: "sm" })}
    >
      {pending ? "Working…" : children}
    </button>
  );
}
