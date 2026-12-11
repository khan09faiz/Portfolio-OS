import Link from "next/link";
import type { CommunityDesign } from "@prisma/client";
import { getTheme } from "@/lib/themes";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import { authorName, avg, parseDesign } from "@/lib/community/designs";
import { formatPrice } from "@/lib/community/payments";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";

export function Stars({ value, count, className }: { value: number; count: number; className?: string }) {
  if (!count) return <span className={className ?? "text-xs text-neutral-500"}>No ratings yet</span>;
  return (
    <span className={className ?? "text-xs text-neutral-600"} aria-label={`Rated ${value.toFixed(1)} out of 5 by ${count} ${count === 1 ? "person" : "people"}`}>
      <span aria-hidden className="text-amber-500">★</span> {value.toFixed(1)} <span className="text-neutral-400">({count})</span>
    </span>
  );
}

export default function DesignCard({ design, author }: { design: CommunityDesign; author: string | null }) {
  const settings = parseDesign(design.design);
  return (
    <article className="group relative">
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 transition-shadow group-hover:shadow-lg">
        <ThemeThumbnail profile={SAMPLE_PROFILE} design={settings} className="aspect-[4/3]" />
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-medium text-neutral-900">
            <Link href={`/community/${design.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {design.name}
            </Link>
          </h3>
          <p className="truncate text-xs text-neutral-500">
            by {authorName(author)}, based on {getTheme(design.themeId).name}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand-ink">{formatPrice(design.priceCents, design.currency)}</span>
      </div>
      <div className="mt-1.5 flex items-center gap-3">
        <Stars value={avg(design)} count={design.ratingCount} />
        <span className="text-xs text-neutral-500">{design.getCount} {design.getCount === 1 ? "use" : "uses"}</span>
        <span className="ml-auto flex gap-1" aria-hidden>
          <span className="h-3 w-3 rounded-full ring-1 ring-neutral-300" style={{ background: settings.accentColor }} />
          <span className="h-3 w-3 rounded-full ring-1 ring-neutral-300" style={{ background: settings.backgroundColor ?? (settings.mode === "dark" ? "#111" : "#fff") }} />
        </span>
      </div>
    </article>
  );
}
