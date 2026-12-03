"use client";

import { useState } from "react";
import type { DailyViewCount } from "@/lib/analytics";

export default function AnalyticsChart({ daily }: { daily: DailyViewCount[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map((d) => d.count));

  if (daily.every((d) => d.count === 0)) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
        No views yet. Share your published link to start seeing traffic here.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6">
      <div className="relative flex h-40 items-end gap-2">
        {daily.map((d, i) => {
          const heightPct = (d.count / max) * 100;
          return (
            <div
              key={d.date}
              className="group relative flex-1"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              {hover === i && (
                <div className="absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-xs font-medium text-white">
                  {d.count} view{d.count === 1 ? "" : "s"}
                </div>
              )}
              <div className="flex h-40 items-end rounded-sm bg-neutral-100">
                <div
                  className="w-full rounded-sm bg-neutral-900 transition-[height]"
                  style={{ height: `${Math.max(heightPct, d.count > 0 ? 4 : 0)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 text-[10px] text-neutral-400">
        {daily.map((d) => {
          const [, month, day] = d.date.split("-").map(Number);
          return (
            <span key={d.date} className="flex-1 text-center">
              {month}/{day}
            </span>
          );
        })}
      </div>
    </div>
  );
}
