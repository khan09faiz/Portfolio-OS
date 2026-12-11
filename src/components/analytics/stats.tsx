import type { Ranked } from "@/lib/analytics";

type Delta = { now: number | null; before: number | null; period: string; lowerIsBetter?: boolean; points?: boolean };

/** Change vs the previous period. Direction is shown with an arrow + words, never color alone. */
function deltaText(d: Delta): string | null {
  if (d.now === null || d.before === null) return null;
  if (d.points) {
    const diff = d.now - d.before;
    return diff === 0 ? `No change vs ${d.period}` : `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff)} pts vs ${d.period}`;
  }
  if (d.before === 0) return d.now > 0 ? `New vs ${d.period}` : null;
  const pct = Math.round(((d.now - d.before) / d.before) * 100);
  return pct === 0 ? `No change vs ${d.period}` : `${pct > 0 ? "▲" : "▼"} ${Math.abs(pct)}% vs ${d.period}`;
}

export function StatTile({ label, value, delta, hint, info }: { label: string; value: number | string; delta?: Delta; hint?: string; info?: string }) {
  const change = delta ? deltaText(delta) : null;
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5">
      <p className="text-xs text-neutral-500" title={info}>
        {label}
        {info && <span className="ml-1 cursor-help text-neutral-400" aria-label={info}>ⓘ</span>}
      </p>
      <p className="mt-1 text-3xl font-semibold tabular-nums text-neutral-900">{value}</p>
      {change ? <p className="mt-1 text-xs text-neutral-600">{change}</p> : hint ? <p className="mt-1 text-xs text-neutral-500">{hint}</p> : null}
    </div>
  );
}

/** Ranked horizontal bars, largest first, one ink; the number is always printed. */
export function RankedBars({ title, items, empty, labelFor, unit = "", max: fixedMax, note }: { title: string; items: Ranked[]; empty: string; labelFor?: (l: string) => string; unit?: string; max?: number; note?: string }) {
  const max = fixedMax ?? Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5">
      <h3 className="mb-3 text-sm font-semibold text-neutral-700">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-neutral-500">{empty}</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((i) => (
            <li key={i.label} title={`${labelFor ? labelFor(i.label) : i.label}: ${i.count}`}>
              <div className="flex justify-between text-sm">
                <span className="truncate text-neutral-800">{labelFor ? labelFor(i.label) : i.label}</span>
                <span className="ml-3 tabular-nums text-neutral-600">{i.count}{unit}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-neutral-100">
                <div className="h-1.5 rounded-full bg-neutral-900" style={{ width: `${(i.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="mt-3 text-xs text-neutral-500">{note}</p>}
    </div>
  );
}

/** Tiny trend line for the dashboard; the numbers beside it carry the values. */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const w = 120;
  const h = 32;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? w / (values.length - 1) : w;
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(h - 2 - (v / max) * (h - 4)).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={label} className="text-neutral-900">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export const CLICK_LABELS: Record<string, string> = {
  email: "Email",
  linkedin: "LinkedIn",
  github: "GitHub",
  twitter: "X / Twitter",
  website: "Website",
  resume: "Resume",
  project: "Project links",
  other: "Other",
};

export const COUNTRY_NAME = (code: string) => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

export const SECTION_LABELS: Record<string, string> = {
  about: "About",
  experience: "Experience",
  projects: "Projects",
  skills: "Skills",
  education: "Education",
  research: "Research",
  achievements: "Achievements",
  custom: "Custom sections",
  contact: "Contact",
};

export const formatDuration = (s: number | null) => (s === null ? "—" : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);
