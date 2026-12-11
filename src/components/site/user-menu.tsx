"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/ui/theme-toggle";

/** Avatar button with the account menu: everything "about me" in one place. */
export default function UserMenu({
  name,
  email,
  liveUrl,
  isAdmin = false,
  signOut,
}: {
  name: string;
  email: string;
  liveUrl: string | null;
  isAdmin?: boolean;
  signOut: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const initials = (name || email).split(/[\s@.]+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "block rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {initials}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-10 z-50 w-64 rounded-xl border border-neutral-200 bg-white p-2 shadow-lg">
          <div className="px-3 pb-2 pt-1">
            <p className="truncate text-sm font-medium text-neutral-900">{name || "Your account"}</p>
            <p className="truncate text-xs text-neutral-500">{email}</p>
          </div>
          <div className="border-t border-neutral-200 pt-1">
            <Link role="menuitem" href="/dashboard" className={item} onClick={() => setOpen(false)}>Dashboard</Link>
            {liveUrl && (
              <a role="menuitem" href={liveUrl} target="_blank" rel="noreferrer" className={item} onClick={() => setOpen(false)}>
                View my live site
              </a>
            )}
            <Link role="menuitem" href="/community/mine" className={item} onClick={() => setOpen(false)}>My designs</Link>
            <Link role="menuitem" href="/settings" className={item} onClick={() => setOpen(false)}>Account settings</Link>
            {isAdmin && <Link role="menuitem" href="/admin" className={item} onClick={() => setOpen(false)}>Admin</Link>}
            <Link role="menuitem" href="/help" className={item} onClick={() => setOpen(false)}>Help center</Link>
            <Link role="menuitem" href="/" className={item} onClick={() => setOpen(false)}>Portfolio OS home</Link>
          </div>
          <div className="mt-1 flex items-center justify-between border-t border-neutral-200 px-3 pb-1 pt-3">
            <span className="text-xs text-neutral-500">Appearance</span>
            <ThemeToggle />
          </div>
          <form action={signOut} className="mt-1 border-t border-neutral-200 pt-1">
            <button role="menuitem" type="submit" className={`${item} w-full text-left`}>Log out</button>
          </form>
        </div>
      )}
    </div>
  );
}
