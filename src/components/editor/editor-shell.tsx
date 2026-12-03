"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ProfileForm from "@/components/profile/profile-form";
import ThemePicker from "@/components/profile/theme-picker";
import PortfolioView from "@/components/portfolio/portfolio-view";
import { hasContent } from "@/components/portfolio/section-visibility";
import { getTheme } from "@/lib/themes";
import ThemeToggle from "@/components/ui/theme-toggle";
import type { DesignSettings, ProfileContent, SectionId } from "@/lib/types";

type Snapshot = { content: ProfileContent; design: DesignSettings };
type Device = "desktop" | "tablet" | "mobile";

const SECTION_LABELS: Record<SectionId, string> = {
  hero: "Hero",
  about: "About",
  experience: "Experience",
  projects: "Projects",
  skills: "Skills",
  education: "Education",
  research: "Research & Publications",
  achievements: "Achievements",
  contact: "Contact",
};

export default function EditorShell({
  portfolioId,
  initialTitle,
  initialSlug,
  initialStatus,
  initialContent,
  initialDesign,
  initialCustomDomain,
  appHost,
}: {
  portfolioId: string;
  initialTitle: string;
  initialSlug: string;
  initialStatus: string;
  initialContent: ProfileContent;
  initialDesign: DesignSettings;
  initialCustomDomain: string | null;
  appHost: string;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [design, setDesign] = useState(initialDesign);
  const [status, setStatus] = useState(initialStatus);
  const [slug] = useState(initialSlug);
  const [customDomain, setCustomDomain] = useState(initialCustomDomain ?? "");
  const [domainError, setDomainError] = useState<string | null>(null);
  const [tab, setTab] = useState<"content" | "design" | "domain">("content");
  const [device, setDevice] = useState<Device>("desktop");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("saved");
  const [publishing, setPublishing] = useState(false);

  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const commit = useCallback(
    (next: Partial<Snapshot>) => {
      setPast((p) => [...p, { content, design }].slice(-30));
      setFuture([]);
      setSaveState("saving");
      if (next.content) setContent(next.content);
      if (next.design) setDesign(next.design);
    },
    [content, design]
  );

  function undo() {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [{ content, design }, ...f]);
    setSaveState("saving");
    setContent(prev.content);
    setDesign(prev.design);
  }

  function redo() {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, { content, design }]);
    setSaveState("saving");
    setContent(next.content);
    setDesign(next.design);
  }

  function resetToThemeDefaults() {
    const theme = getTheme(design.themeId);
    commit({
      design: {
        ...design,
        mode: theme.defaultMode,
        accentColor: theme.defaultAccent,
        fontFamily: theme.fontFamily,
      },
    });
  }

  // Autosave, debounced. Dirty state is set at the point of mutation
  // (commit/undo/redo/title/domain handlers), not here.
  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const res = await fetch(`/api/portfolios/${portfolioId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, designSettings: design, customDomain }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setDomainError(body.error ?? null);
      } else {
        setDomainError(null);
      }
      setSaveState("saved");
    }, 900);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [title, content, design, customDomain, portfolioId]);

  async function togglePublish() {
    setPublishing(true);
    const action = status === "published" ? "unpublish" : "publish";
    const res = await fetch(`/api/portfolios/${portfolioId}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const body = await res.json();
    setStatus(body.portfolio.status);
    setPublishing(false);
  }

  function toggleSection(section: SectionId) {
    const hidden = design.hiddenSections.includes(section)
      ? design.hiddenSections.filter((s) => s !== section)
      : [...design.hiddenSections, section];
    commit({ design: { ...design, hiddenSections: hidden } });
  }

  function moveSection(section: SectionId, dir: -1 | 1) {
    const order = [...design.sectionOrder];
    const i = order.indexOf(section);
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    commit({ design: { ...design, sectionOrder: order } });
  }

  const publicUrl = `/u/${slug}`;

  return (
    <div className="flex h-screen flex-col bg-neutral-50">
      <header className="flex h-14 items-center justify-between border-b border-neutral-200 bg-white px-4">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="text-sm text-neutral-500 hover:text-neutral-900">
            ← Dashboard
          </Link>
          <Input
            className="h-8 w-56"
            value={title}
            onChange={(e) => {
              setSaveState("saving");
              setTitle(e.target.value);
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle className="mr-1" />
          <span className="text-xs text-neutral-400">
            {saveState === "saving" ? "Saving…" : "Saved"}
          </span>
          <Button size="sm" variant="ghost" onClick={undo} disabled={past.length === 0}>
            Undo
          </Button>
          <Button size="sm" variant="ghost" onClick={redo} disabled={future.length === 0}>
            Redo
          </Button>
          <div className="mx-2 flex gap-1 rounded-lg border border-neutral-200 p-1">
            {(["desktop", "tablet", "mobile"] as Device[]).map((d) => (
              <button
                key={d}
                onClick={() => setDevice(d)}
                className={clsx(
                  "rounded-md px-2.5 py-1 text-xs capitalize",
                  device === d ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
                )}
              >
                {d}
              </button>
            ))}
          </div>
          {status === "published" && (
            <a href={publicUrl} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline">View live</Button>
            </a>
          )}
          <Button size="sm" onClick={togglePublish} disabled={publishing}>
            {publishing
              ? "Working…"
              : status === "published"
              ? "Unpublish"
              : "Publish"}
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-[420px] overflow-y-auto border-r border-neutral-200 bg-white p-6">
          <div className="mb-6 flex gap-1 rounded-lg border border-neutral-200 p-1">
            {(["content", "design", "domain"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={clsx(
                  "flex-1 rounded-md py-1.5 text-sm font-medium capitalize",
                  tab === t ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === "content" && (
            <ProfileForm value={content} onChange={(next) => commit({ content: next })} />
          )}

          {tab === "domain" && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-2 font-medium text-neutral-900">Public URL</h3>
                <p className="rounded-lg bg-neutral-50 px-3 py-2 text-sm text-neutral-700">
                  {appHost}{publicUrl}
                </p>
              </div>
              <div>
                <h3 className="mb-2 font-medium text-neutral-900">Custom domain</h3>
                <p className="mb-3 text-sm text-neutral-600">
                  Point your domain&apos;s DNS at this deployment (a CNAME or A record to where
                  Portfolio OS is hosted), then enter it here. We don&apos;t yet verify domain
                  ownership — once DNS resolves to this app, requests for that host will serve
                  this portfolio automatically.
                </p>
                <Input
                  placeholder="yourname.com"
                  value={customDomain}
                  onChange={(e) => {
                    setSaveState("saving");
                    setCustomDomain(e.target.value);
                  }}
                />
                {domainError && <p className="mt-2 text-sm text-red-600">{domainError}</p>}
                {customDomain && !domainError && (
                  <p className="mt-2 text-xs text-neutral-500">
                    Will be live at this domain once DNS points here and the portfolio is published.
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === "design" && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 font-medium text-neutral-900">Theme</h3>
                <ThemePicker
                  value={design.themeId}
                  onChange={(themeId) => {
                    const theme = getTheme(themeId);
                    commit({
                      design: {
                        ...design,
                        themeId,
                        accentColor: theme.defaultAccent,
                        mode: theme.defaultMode,
                        fontFamily: theme.fontFamily,
                      },
                    });
                  }}
                />
              </div>

              <div>
                <h3 className="mb-1 font-medium text-neutral-900">Portfolio appearance</h3>
                <p className="mb-3 text-xs text-neutral-500">
                  How visitors see your published site. Separate from this editor&apos;s theme.
                </p>
                <div className="flex gap-1 rounded-lg border border-neutral-200 p-1">
                  {(["light", "dark"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => commit({ design: { ...design, mode: m } })}
                      className={clsx(
                        "flex-1 rounded-md py-1.5 text-sm font-medium capitalize",
                        design.mode === m
                          ? "bg-neutral-900 text-white"
                          : "text-neutral-600 hover:bg-neutral-100"
                      )}
                    >
                      {m === "light" ? "☀ Light" : "☾ Dark"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-medium text-neutral-900">Accent color</h3>
                <input
                  type="color"
                  value={design.accentColor}
                  onChange={(e) => commit({ design: { ...design, accentColor: e.target.value } })}
                  className="h-10 w-20 cursor-pointer rounded border border-neutral-300"
                />
              </div>

              <div>
                <h3 className="mb-3 font-medium text-neutral-900">Sections</h3>
                <div className="space-y-2">
                  {design.sectionOrder.map((section, i) => {
                    const available = hasContent(content, section);
                    const hidden = design.hiddenSections.includes(section);
                    return (
                      <div
                        key={section}
                        className={clsx(
                          "flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2",
                          !available && "opacity-40"
                        )}
                      >
                        <span className="text-sm">{SECTION_LABELS[section]}</span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => moveSection(section, -1)}
                            disabled={i === 0}
                            className="text-xs text-neutral-500 disabled:opacity-30"
                          >
                            ↑
                          </button>
                          <button
                            onClick={() => moveSection(section, 1)}
                            disabled={i === design.sectionOrder.length - 1}
                            className="text-xs text-neutral-500 disabled:opacity-30"
                          >
                            ↓
                          </button>
                          <button
                            onClick={() => toggleSection(section)}
                            disabled={!available}
                            className="ml-2 text-xs font-medium text-neutral-700 underline-offset-2 hover:underline disabled:no-underline"
                          >
                            {hidden ? "Show" : "Hide"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <Button variant="outline" size="sm" onClick={resetToThemeDefaults}>
                Reset to theme defaults
              </Button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto bg-neutral-100 p-8">
          <div
            className={clsx(
              "mx-auto overflow-hidden rounded-xl border border-neutral-300 bg-white shadow-sm transition-all",
              device === "desktop" && "w-full",
              device === "tablet" && "w-[768px]",
              device === "mobile" && "w-[390px]"
            )}
          >
            <PortfolioView profile={content} design={design} />
          </div>
        </div>
      </div>
    </div>
  );
}
