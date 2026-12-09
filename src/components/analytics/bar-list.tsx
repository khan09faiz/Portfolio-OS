import type { Breakdown } from "@/lib/analytics-summary";

/**
 * Ranked horizontal bars, one hue, largest first: a name, a bar from a shared
 * baseline, and the count at the bar's tip. Every value is printed, so nothing
 * hides behind a hover.
 */
export default function BarList({
  title,
  rows,
  label = (key) => key,
  empty,
}: {
  title: string;
  rows: Breakdown;
  label?: (key: string) => string;
  empty: string;
}) {
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-6">
      <h2 className="mb-4 text-sm font-semibold text-neutral-600">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-500">{empty}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => {
            const share = Math.round((r.count / total) * 100);
            return (
              <li key={r.key} className="grid grid-cols-[minmax(0,11rem)_1fr] items-center gap-3 text-sm">
                <span className="truncate text-neutral-700" title={label(r.key)}>
                  {label(r.key)}
                </span>
                <span className="flex min-w-0 items-center gap-2" title={`${share}% of tracked visits`}>
                  <span
                    className="h-3 rounded-r-[4px] bg-neutral-900"
                    style={{ width: `calc((100% - 3rem) * ${r.count / max})`, minWidth: 2 }}
                  />
                  <span className="tabular-nums text-neutral-900">{r.count.toLocaleString("en-US")}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
