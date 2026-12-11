"use client";

import { useState } from "react";
import type { DailyViewCount } from "@/lib/analytics";

const fmtDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  // Fixed locale + UTC so the server render and the browser agree (no hydration mismatch).
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { month: "short", day: "numeric", timeZone: "UTC" });
};

/** Visitors or views per day — one series at a time (switchable), so one ink color and no legend. */
export default function AnalyticsChart({ daily }: { daily: DailyViewCount[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [metric, setMetric] = useState<"visitors" | "count">("visitors");
  const value = (d: DailyViewCount) => (metric === "visitors" ? d.visitors : d.count);
  const max = Math.max(1, ...daily.map(value));

  if (daily.every((d) => d.count === 0)) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
        No visits yet. Share your link — on LinkedIn, in your email signature, on your resume — and they&apos;ll show up here.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6">
      <div className="mb-4 inline-flex gap-1 rounded-lg border border-neutral-200 p-1" role="radiogroup" aria-label="Chart metric">
        {(["visitors", "count"] as const).map((m) => (
          <button
            key={m}
            role="radio"
            aria-checked={metric === m}
            onClick={() => setMetric(m)}
            className={"rounded-md px-3 py-1 text-xs font-medium " + (metric === m ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100")}
          >
            {m === "visitors" ? "Visitors" : "Page views"}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <div className="flex h-40 flex-col justify-between text-right text-[10px] tabular-nums text-neutral-400" aria-hidden>
          <span>{max}</span>
          <span>0</span>
        </div>
        <div className="relative flex h-40 flex-1 items-end gap-px border-b border-neutral-200" role="img" aria-label={`${metric === "visitors" ? "Visitors" : "Page views"} per day over the last ${daily.length} days`}>
          {daily.map((d, i) => (
            <div
              key={d.date}
              className="relative flex h-full flex-1 items-end"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              {hover === i && (
                <div className="pointer-events-none absolute -top-12 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-xs text-white shadow">
                  <div className="font-medium">{fmtDay(d.date)}</div>
                  {d.count} view{d.count === 1 ? "" : "s"} · {d.visitors} visitor{d.visitors === 1 ? "" : "s"}
                </div>
              )}
              <div
                className={"w-full rounded-t-[4px] transition-[height] " + (hover === null || hover === i ? "bg-neutral-900" : "bg-neutral-400")}
                style={{ height: `${value(d) ? Math.max((value(d) / max) * 100, 3) : 0}%` }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="ml-8 mt-2 flex justify-between text-[10px] text-neutral-400">
        <span>{fmtDay(daily[0].date)}</span>
        <span>{fmtDay(daily[daily.length - 1].date)}</span>
      </div>
      <details className="mt-3 text-xs text-neutral-500">
        <summary className="cursor-pointer">Show as table</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead>
            <tr><th className="py-1 font-medium">Day</th><th className="py-1 font-medium">Views</th><th className="py-1 font-medium">Visitors</th></tr>
          </thead>
          <tbody>
            {daily.map((d) => (
              <tr key={d.date} className="border-t border-neutral-100"><td className="py-1">{fmtDay(d.date)}</td><td>{d.count}</td><td>{d.visitors}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
