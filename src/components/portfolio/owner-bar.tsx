"use client";

import { useState } from "react";

/**
 * Shown only to the signed-in owner on their own live site (the server decides;
 * visitors never receive this component). A way back to the app without
 * putting any Portfolio OS links on the public page.
 */
export default function OwnerBar({
  editHref,
  analyticsHref,
  dashboardHref,
  hasChanges,
  visitors7d,
}: {
  editHref: string;
  analyticsHref: string;
  dashboardHref: string;
  hasChanges: boolean;
  visitors7d: number;
}) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;

  const link = "rounded-full px-3 py-1.5 font-medium transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white";
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-3 print:hidden">
      <div
        role="region"
        aria-label="Owner tools (only you can see this)"
        className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-[#16181d] py-1.5 pl-4 pr-1.5 text-sm text-white shadow-2xl ring-1 ring-white/10"
        style={{ fontFamily: "var(--font-geist-sans), system-ui, sans-serif", colorScheme: "dark" }}
      >
        <span className="mr-1 flex shrink-0 items-center gap-2 whitespace-nowrap text-white/70">
          <span aria-hidden className="h-2 w-2 rounded-full bg-[#4ade80]" />
          Your live site
          <span className="hidden text-white/50 sm:inline">· {visitors7d} visitor{visitors7d === 1 ? "" : "s"} this week</span>
        </span>
        {hasChanges && (
          <a href={editHref} className="shrink-0 whitespace-nowrap rounded-full bg-[#fbbf24] px-3 py-1.5 text-xs font-semibold text-[#1c1917]" title="You have edits that aren't live yet">
            Edits not live
          </a>
        )}
        <a href={editHref} className={`${link} shrink-0`}>Edit</a>
        <a href={analyticsHref} className={`${link} shrink-0`}>Analytics</a>
        <a href={dashboardHref} className={`${link} shrink-0 bg-white text-[#16181d] hover:bg-white/90`}>Dashboard</a>
        <button
          type="button"
          onClick={() => setHidden(true)}
          aria-label="Hide this bar"
          title="Hide (visitors never see this bar)"
          className="ml-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/15 hover:text-white"
        >
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden><path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      </div>
    </div>
  );
}
