"use client";

import { useState } from "react";
import clsx from "clsx";
import type { DailyViewCount } from "@/lib/analytics-summary";
import { countAxis } from "@/lib/chart-scale";

const PLOT_HEIGHT = 160; // px

function shortDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${month}/${day}`;
}

function longDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

/** Daily views as columns; hover or focus a day for its views and visitors. */
export default function AnalyticsChart({ daily }: { daily: DailyViewCount[] }) {
  const [active, setActive] = useState<number | null>(null);

  if (daily.every((d) => d.views === 0)) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
        No visits in the last 14 days. Share your published link to start seeing traffic here.
      </div>
    );
  }

  const { top, ticks } = countAxis(Math.max(...daily.map((d) => d.views)));
  const peak = daily.reduce((best, d, i) => (d.views > daily[best].views ? i : best), 0);

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6">
      <div className="flex gap-3">
        {/* Y axis */}
        <div className="relative w-8 shrink-0 text-right text-[11px] text-neutral-500" style={{ height: PLOT_HEIGHT }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: PLOT_HEIGHT * (1 - t / top) }}>
              {t.toLocaleString("en-US")}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          {/* Gridlines: hairline, solid, recessive. */}
          {ticks.map((t) => (
            <div
              key={t}
              aria-hidden
              className={clsx("absolute inset-x-0 h-px", t === 0 ? "bg-neutral-300" : "bg-neutral-100")}
              style={{ top: PLOT_HEIGHT * (1 - t / top) }}
            />
          ))}

          <div className="relative flex" style={{ height: PLOT_HEIGHT }} onMouseLeave={() => setActive(null)}>
            {daily.map((d, i) => {
              const height = (d.views / top) * PLOT_HEIGHT;
              const label = `${longDate(d.date)}: ${plural(d.views, "view")}, ${plural(d.visitors, "visitor")}`;
              return (
                // The whole day column is the hit target, not just the painted bar.
                <div
                  key={d.date}
                  role="img"
                  tabIndex={0}
                  aria-label={label}
                  className="relative flex flex-1 items-end justify-center outline-none focus-visible:bg-neutral-100"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                >
                  {i === peak && active === null && (
                    <span
                      className="absolute text-[11px] font-medium text-neutral-700"
                      style={{ bottom: height + 4 }}
                    >
                      {d.views.toLocaleString("en-US")}
                    </span>
                  )}
                  <div
                    className={clsx(
                      "w-full max-w-6 rounded-t-[4px] transition-colors",
                      active === i ? "bg-neutral-600" : "bg-neutral-900"
                    )}
                    style={{ height: d.views > 0 ? Math.max(height, 2) : 0, marginInline: 1 }}
                  />
                  {active === i && (
                    <div
                      role="tooltip"
                      className={clsx(
                        "pointer-events-none absolute z-10 whitespace-nowrap rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs shadow-sm",
                        i < 3 ? "left-0" : i > daily.length - 4 ? "right-0" : "left-1/2 -translate-x-1/2"
                      )}
                      style={{ bottom: height + 8 }}
                    >
                      <p className="font-semibold text-neutral-900">{plural(d.views, "view")}</p>
                      <p className="text-neutral-600">{plural(d.visitors, "visitor")}</p>
                      <p className="text-neutral-500">{longDate(d.date)}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex text-[10px] text-neutral-500" aria-hidden>
            {daily.map((d) => (
              <span key={d.date} className="flex-1 text-center">
                {shortDate(d.date)}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-neutral-600 hover:text-neutral-900">Show as table</summary>
        <table className="mt-3 w-full text-left">
          <thead className="text-xs text-neutral-500">
            <tr>
              <th className="py-1 font-medium">Date</th>
              <th className="py-1 text-right font-medium">Views</th>
              <th className="py-1 text-right font-medium">Visitors</th>
            </tr>
          </thead>
          <tbody className="text-neutral-900">
            {daily.map((d) => (
              <tr key={d.date} className="border-t border-neutral-100">
                <td className="py-1">{longDate(d.date)}</td>
                <td className="py-1 text-right tabular-nums">{d.views.toLocaleString("en-US")}</td>
                <td className="py-1 text-right tabular-nums">{d.visitors.toLocaleString("en-US")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
