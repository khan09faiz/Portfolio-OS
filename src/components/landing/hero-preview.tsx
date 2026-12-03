"use client";

import { useState } from "react";
import clsx from "clsx";
import { THEMES } from "@/lib/themes";
import { defaultDesignSettings } from "@/lib/types";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";

export default function HeroPreview() {
  const [themeId, setThemeId] = useState("developer");
  const base = defaultDesignSettings(themeId);
  const [modeOverride, setModeOverride] = useState<"light" | "dark" | null>(null);
  const design = { ...base, mode: modeOverride ?? base.mode };

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-xl">
        <div className="flex items-center gap-1.5 border-b border-neutral-200 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
          <span className="ml-3 truncate rounded-md bg-white px-3 py-0.5 text-xs text-neutral-500">
            portfolioos.com/u/maya-chen
          </span>
        </div>
        <ThemeThumbnail profile={SAMPLE_PROFILE} design={design} className="aspect-[16/11]" />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Preview theme">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={themeId === t.id}
            onClick={() => {
              setThemeId(t.id);
              setModeOverride(null);
            }}
            className={clsx(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              themeId === t.id
                ? "border-neutral-900 bg-neutral-900 text-white"
                : "border-neutral-300 text-neutral-600 hover:border-neutral-500"
            )}
          >
            {t.name}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setModeOverride(design.mode === "dark" ? "light" : "dark")}
          className="ml-auto rounded-full border border-neutral-300 px-3 py-1 text-xs font-medium text-neutral-600 hover:border-neutral-500"
        >
          {design.mode === "dark" ? "☀ Light" : "☾ Dark"}
        </button>
      </div>
    </div>
  );
}
