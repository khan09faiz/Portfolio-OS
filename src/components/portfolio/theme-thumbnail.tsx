"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import PortfolioView from "@/components/portfolio/portfolio-view";
import type { DesignSettings, ProfileContent } from "@/lib/types";

const RENDER_WIDTH = 1280;

/**
 * A real, scaled-down render of a portfolio (not a mock image), so previews
 * always match what the theme actually produces. Non-interactive.
 */
export default function ThemeThumbnail({
  profile,
  design,
  className,
}: {
  profile: ProfileContent;
  design: DesignSettings;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / RENDER_WIDTH));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden className={clsx("relative overflow-hidden", className)}>
      <div
        inert
        className="pointer-events-none absolute left-0 top-0 origin-top-left select-none"
        style={{ width: RENDER_WIDTH, transform: `scale(${scale})`, opacity: scale ? 1 : 0 }}
      >
        <PortfolioView profile={profile} design={design} />
      </div>
    </div>
  );
}
