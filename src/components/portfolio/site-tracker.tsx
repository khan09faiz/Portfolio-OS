"use client";

import { useEffect } from "react";

/**
 * Engagement reporting for a live portfolio. No cookies, no third parties.
 * Measures active time (tab visible), furthest scroll and which sections came
 * into view, and sends them when the visitor leaves or hides the tab. Link
 * clicks are reported as they happen.
 */
function classify(href: string, text: string): string | null {
  if (href.startsWith("mailto:")) return "email";
  if (!/^https?:/i.test(href)) return null;
  if (/linkedin\.com/i.test(href)) return "linkedin";
  if (/github\.com/i.test(href)) return "github";
  if (/(?:twitter|x)\.com/i.test(href)) return "twitter";
  if (/resume|cv\b|\.pdf($|\?)/i.test(href) || /resume|cv\b/i.test(text)) return "resume";
  if (/demo|live|project|view|repo|code/i.test(text)) return "project";
  return "website";
}

function send(body: object) {
  const payload = JSON.stringify(body);
  if (!navigator.sendBeacon?.("/api/track", new Blob([payload], { type: "application/json" }))) {
    fetch("/api/track", { method: "POST", body: payload, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  }
}

export default function SiteTracker({ portfolioId, viewId }: { portfolioId: string; viewId: string | null }) {
  useEffect(() => {
    if (!viewId) return;
    let activeMs = 0;
    let since = document.visibilityState === "visible" ? performance.now() : null;
    let maxScroll = 0;
    const seen = new Set<string>();

    const elapsed = () => activeMs + (since !== null ? performance.now() - since : 0);
    const flush = () => send({ type: "engage", p: portfolioId, v: viewId, ms: Math.round(elapsed()), scroll: maxScroll, sections: [...seen] });

    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max <= 0 ? 100 : Math.round((window.scrollY / max) * 100);
      if (pct > maxScroll) maxScroll = Math.min(100, pct);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (since !== null) activeMs += performance.now() - since;
        since = null;
        flush();
      } else {
        since = performance.now();
      }
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest("a");
      if (!a) return;
      const t = classify(a.getAttribute("href") ?? "", a.textContent ?? "");
      if (t) send({ type: "click", p: portfolioId, v: viewId, t });
    };

    // Sections are `display: contents` wrappers; observe their rendered children.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target as HTMLElement).closest<HTMLElement>("[data-section]")?.dataset.section;
          if (e.isIntersecting && id) seen.add(id);
        }
      },
      { threshold: 0.3 }
    );
    document.querySelectorAll<HTMLElement>("[data-section]").forEach((s) => {
      for (const child of Array.from(s.children)) observer.observe(child);
    });

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    document.addEventListener("click", onClick, { capture: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("click", onClick, { capture: true });
    };
  }, [portfolioId, viewId]);
  return null;
}
