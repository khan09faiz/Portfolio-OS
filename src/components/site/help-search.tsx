"use client";

import { useMemo, useState } from "react";
import type { HelpArticle, HelpTopic } from "@/lib/help";

/** Instant search over the help articles; results jump to the article. */
export default function HelpSearch({ articles, topics }: { articles: HelpArticle[]; topics: HelpTopic[] }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return articles
      .map((a) => {
        const title = a.title.toLowerCase();
        const text = `${a.body.join(" ")} ${(a.steps ?? []).join(" ")}`.toLowerCase();
        if (!words.every((w) => title.includes(w) || text.includes(w))) return null;
        return { a, score: words.filter((w) => title.includes(w)).length };
      })
      .filter((r): r is { a: HelpArticle; score: number } => r !== null)
      .sort((x, y) => y.score - x.score)
      .slice(0, 8);
  }, [articles, q]);

  return (
    <div className="relative">
      <label htmlFor="help-q" className="sr-only">Search help</label>
      <div className="flex items-center gap-3 rounded-xl border border-neutral-300 bg-white px-4 shadow-sm focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25">
        <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-neutral-400" aria-hidden><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m13.5 13.5 3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        <input
          id="help-q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Try “deploy”, “LinkedIn” or “bounce rate”"
          className="h-14 w-full bg-transparent text-base text-neutral-900 outline-none placeholder:text-neutral-400"
          autoComplete="off"
        />
      </div>
      {q.trim() && (
        <div role="region" aria-live="polite" className="absolute inset-x-0 top-full z-20 mt-2 rounded-xl border border-neutral-200 bg-white p-2 shadow-xl">
          {results.length === 0 ? (
            <p className="px-3 py-4 text-sm text-neutral-600">No articles match “{q}”. Browse the topics below instead.</p>
          ) : (
            <ul>
              {results.map(({ a }) => (
                <li key={a.id}>
                  <a href={`#${a.id}`} onClick={() => setQ("")} className="block rounded-lg px-3 py-2.5 hover:bg-neutral-100">
                    <span className="block text-sm font-medium text-neutral-900">{a.title}</span>
                    <span className="block text-xs text-neutral-500">{topics.find((t) => t.id === a.topic)?.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
