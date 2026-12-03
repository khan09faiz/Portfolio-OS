"use client";

import clsx from "clsx";
import { THEMES } from "@/lib/themes";

export default function ThemePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (themeId: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {THEMES.map((theme) => (
        <button
          key={theme.id}
          type="button"
          onClick={() => onChange(theme.id)}
          className={clsx(
            "overflow-hidden rounded-2xl border-2 text-left transition-colors",
            value === theme.id ? "border-neutral-900" : "border-neutral-200 hover:border-neutral-400"
          )}
        >
          <div
            className="flex h-24 items-center gap-1.5 px-5"
            style={{ background: theme.palette[0] }}
          >
            {theme.palette.map((c) => (
              <span key={c} className="h-3 w-3 rounded-full" style={{ background: c }} />
            ))}
          </div>
          <div className="bg-white p-4">
            <h3 className="font-medium text-neutral-900">{theme.name}</h3>
            <p className="mt-1 text-xs text-neutral-600">{theme.description}</p>
          </div>
        </button>
      ))}
    </div>
  );
}
