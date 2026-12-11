"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import clsx from "clsx";

export type CommandItem = { label: string; href: string; group: string; hint?: string; external?: boolean; keywords?: string };

/**
 * Quick search: Ctrl/⌘ K (or "/") from anywhere in the app jumps to a page,
 * a portfolio's editor or analytics, the live site, or a help article.
 */
export default function CommandMenu({ items }: { items: CommandItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return items.filter((i) => i.group !== "Help").concat(items.filter((i) => i.group === "Help").slice(0, 4));
    return items.filter((i) => {
      const hay = `${i.label} ${i.group} ${i.keywords ?? ""}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [items, query]);

  function close() {
    setOpen(false);
    setQuery("");
    setActive(0);
  }

  function go(item: CommandItem | undefined) {
    if (!item) return;
    close();
    if (item.external) window.open(item.href, "_blank", "noopener");
    else router.push(item.href);
  }

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-8 items-center gap-2 whitespace-nowrap rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 text-sm text-neutral-500 transition-colors hover:border-neutral-300 hover:text-neutral-700 sm:w-60"
        aria-label="Search (Ctrl K)"
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m13.5 13.5 3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        <span className="hidden sm:inline">Search or jump to</span>
        <kbd className="ml-auto hidden rounded border border-neutral-200 bg-white px-1.5 text-[11px] font-medium text-neutral-500 sm:inline">Ctrl K</kbd>
      </button>

      {/* Portalled to <body>: the header's backdrop blur would otherwise trap a fixed overlay inside it. */}
      {open && createPortal(
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-neutral-950/40 p-4 pt-[12vh]" onMouseDown={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            className="w-full max-w-lg overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <input
              ref={inputRef}
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") close();
                else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
                else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                else if (e.key === "Enter") { e.preventDefault(); go(results[active]); }
              }}
              placeholder="Search pages, portfolios and help…"
              aria-label="Search"
              aria-controls="command-results"
              aria-activedescendant={results[active] ? `cmd-${active}` : undefined}
              className="w-full border-b border-neutral-200 bg-transparent px-4 py-3.5 text-[15px] text-neutral-900 outline-none placeholder:text-neutral-400"
            />
            <ul id="command-results" ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
              {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-neutral-500">Nothing matches “{query}”. Try “analytics”, “deploy” or “password”.</li>}
              {results.map((item, i) => {
                const heading = item.group !== results[i - 1]?.group ? item.group : null;
                return (
                  <li key={`${item.group}-${item.href}-${item.label}`} role="presentation">
                    {heading && <p className="px-3 pb-1 pt-3 text-xs font-medium text-neutral-500 first:pt-1">{heading}</p>}
                    <div
                      id={`cmd-${i}`}
                      data-index={i}
                      role="option"
                      aria-selected={i === active}
                      onMouseMove={() => setActive(i)}
                      onClick={() => go(item)}
                      className={clsx("flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm", i === active ? "bg-brand-soft text-brand-ink" : "text-neutral-800")}
                    >
                      <span className="truncate">{item.label}</span>
                      {item.hint && <span className="shrink-0 text-xs text-neutral-500">{item.hint}</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="border-t border-neutral-200 px-4 py-2 text-xs text-neutral-500">Use ↑ ↓ to move, Enter to open, Esc to close</p>
          </div>
        </div>
      , document.body)}
    </>
  );
}
