"use client";

import clsx from "clsx";
import { THEMES } from "@/lib/themes";
import { defaultDesignSettings, type ProfileContent } from "@/lib/types";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import { fontStack } from "@/lib/font-options";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";

export default function ThemePicker({
  value,
  onChange,
  profile,
}: {
  value: string;
  onChange: (themeId: string) => void;
  /** Preview with the user's own content when they have some. */
  profile?: ProfileContent;
}) {
  const previewProfile = profile?.fullName ? profile : SAMPLE_PROFILE;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {THEMES.map((theme) => {
        const selected = value === theme.id;
        return (
          <div
            key={theme.id}
            className={clsx(
              "relative overflow-hidden rounded-2xl border-2 bg-white transition-colors",
              selected ? "border-neutral-900" : "border-neutral-200 hover:border-neutral-400"
            )}
          >
            <ThemeThumbnail
              profile={previewProfile}
              design={defaultDesignSettings(theme.id)}
              className="aspect-[16/10] border-b border-neutral-200"
            />
            <div className="p-4 pb-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-medium text-neutral-900">{theme.name}</h3>
                <div className="flex gap-1" aria-label="Color palette">
                  {theme.palette.map((c) => (
                    <span key={c} className="h-3 w-3 rounded-full ring-1 ring-neutral-300" style={{ background: c }} />
                  ))}
                </div>
              </div>
              <p className="mt-1 text-xs text-neutral-600">{theme.description}</p>
              <p className="mt-2 text-xs text-neutral-500" style={{ fontFamily: fontStack(theme.fontFamily) }}>
                Aa — {theme.fontFamily}
              </p>
            </div>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(theme.id)}
              className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
            >
              <span className="sr-only">Use the {theme.name} theme</span>
            </button>
            <div className="relative z-10 px-4 pb-3">
              <a
                href={`/demo/${theme.id}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-neutral-500 underline-offset-2 hover:text-neutral-900 hover:underline"
              >
                Live demo ↗
              </a>
            </div>
          </div>
        );
      })}
    </div>
  );
}
