"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Button, buttonClass } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ProfileForm from "@/components/profile/profile-form";
import ThemePicker from "@/components/profile/theme-picker";
import PortfolioView from "@/components/portfolio/portfolio-view";
import { hasContent } from "@/components/portfolio/section-visibility";
import { getTheme } from "@/lib/themes";
import { FONT_OPTIONS } from "@/lib/font-options";
import ThemeToggle from "@/components/ui/theme-toggle";
import { snapshotKey } from "@/lib/snapshot";
import {
  normalizeDesign,
  normalizeProfile,
  type DesignSettings,
  type ProfileContent,
  type SectionId,
} from "@/lib/types";

type Snapshot = { content: ProfileContent; design: DesignSettings };
type Device = "desktop" | "tablet" | "mobile";
type Tab = "content" | "design" | "publish" | "history";
type SaveState = "saved" | "saving" | "error";
type Version = { id: string; createdAt: string; kind?: string; content: ProfileContent; design: DesignSettings };

const SECTION_LABELS: Record<SectionId, string> = {
  hero: "Hero",
  about: "About",
  experience: "Experience",
  projects: "Projects",
  skills: "Skills",
  education: "Education",
  research: "Research & Publications",
  achievements: "Achievements",
  custom: "Custom sections",
  contact: "Contact",
};

const DEVICE_WIDTH: Record<Device, string> = {
  desktop: "w-full",
  tablet: "w-[768px] max-w-full",
  mobile: "w-[390px] max-w-full",
};

export default function EditorShell({
  portfolioId,
  initialTitle,
  initialSlug,
  initialStatus,
  initialContent,
  initialDesign,
  initialCustomDomain,
  initialLive,
  appOrigin,
}: {
  portfolioId: string;
  initialTitle: string;
  initialSlug: string;
  initialStatus: string;
  initialContent: ProfileContent;
  initialDesign: DesignSettings;
  initialCustomDomain: string | null;
  /** The published snapshot visitors see, or null when not published. */
  initialLive: Snapshot | null;
  appOrigin: string;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(() => normalizeProfile(initialContent));
  const [design, setDesign] = useState(() => normalizeDesign(initialDesign));
  const [status, setStatus] = useState(initialStatus);
  const [slug, setSlug] = useState(initialSlug);
  const [live, setLive] = useState<Snapshot | null>(initialLive);
  const [previewVersion, setPreviewVersion] = useState<"draft" | "live">("draft");
  const [tab, setTab] = useState<Tab>("content");
  const [device, setDevice] = useState<Device>("desktop");
  const [mobilePane, setMobilePane] = useState<"edit" | "preview">("edit");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSaved = useRef(JSON.stringify({ title: initialTitle, content, design }));
  const latestPayload = useRef("");

  // Published portfolios keep serving `live` until the owner publishes again.
  const draftKey = useMemo(() => snapshotKey(content, design), [content, design]);
  const liveKey = useMemo(() => (live ? snapshotKey(live.content, live.design) : null), [live]);
  const pendingChanges = status === "published" && liveKey !== null && liveKey !== draftKey;
  const showingLive = previewVersion === "live" && pendingChanges && live !== null;

  const commit = useCallback(
    (next: Partial<Snapshot>) => {
      setPast((p) => [...p, { content, design }].slice(-50));
      setFuture([]);
      setSaveState("saving");
      setPreviewVersion("draft");
      if (next.content) setContent(next.content);
      if (next.design) setDesign(next.design);
    },
    [content, design]
  );

  const undo = useCallback(() => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [{ content, design }, ...f]);
    setSaveState("saving");
    setPreviewVersion("draft");
    setContent(prev.content);
    setDesign(prev.design);
  }, [past, content, design]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, { content, design }]);
    setSaveState("saving");
    setPreviewVersion("draft");
    setContent(next.content);
    setDesign(next.design);
  }, [future, content, design]);

  // Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z, except inside text fields (they have their own undo).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable]")) return;
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // Debounced autosave of the private draft; skipped when nothing changed since the last save.
  useEffect(() => {
    const payload = JSON.stringify({ title, content, design });
    latestPayload.current = payload;
    if (payload === lastSaved.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      // Publishing saves too; don't send the same state twice.
      if (payload === lastSaved.current) {
        setSaveState("saved");
        return;
      }
      try {
        const res = await fetch(`/api/portfolios/${portfolioId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, content, designSettings: design }),
        });
        if (!res.ok) throw new Error(String(res.status));
        lastSaved.current = payload;
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, 800);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [title, content, design, portfolioId]);

  // Don't let people close the tab on unsaved work.
  useEffect(() => {
    if (saveState === "saved") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState]);

  async function postPublish(body: Record<string, unknown>) {
    const res = await fetch(`/api/portfolios/${portfolioId}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "Couldn't update publish status.");
    return data;
  }

  /** Publishes exactly what's in the editor right now (and saves it as the draft). */
  async function publish() {
    if (
      status !== "published" &&
      !window.confirm("Publish this portfolio? It will be publicly visible to anyone with the link.")
    ) {
      return;
    }
    setPublishing(true);
    setPublishError(null);
    const sent = { title, content, design };
    const sentPayload = JSON.stringify(sent);
    try {
      await postPublish({ action: "publish", title, content, designSettings: design });
      lastSaved.current = sentPayload;
      if (latestPayload.current === sentPayload) setSaveState("saved");
      setLive({ content: sent.content, design: sent.design });
      setStatus("published");
      setPreviewVersion("draft");
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : "Couldn't publish.");
    } finally {
      setPublishing(false);
    }
  }

  async function unpublish() {
    if (!window.confirm("Unpublish this portfolio? The public link will stop working until you publish again.")) {
      return;
    }
    setPublishing(true);
    setPublishError(null);
    try {
      await postPublish({ action: "unpublish" });
      setStatus("draft");
      setLive(null);
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : "Couldn't unpublish.");
    } finally {
      setPublishing(false);
    }
  }

  /** Puts the live version back into the editor. Undoable like any other edit. */
  function discardChanges() {
    if (!live) return;
    if (!window.confirm("Discard your unpublished changes and go back to the live version?")) return;
    commit({ content: live.content, design: live.design });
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
    if (j < 0 || j >= order.length || order[j] === "hero") return;
    [order[i], order[j]] = [order[j], order[i]];
    commit({ design: { ...design, sectionOrder: order } });
  }

  const saveLabel = saveState === "saving" ? "Saving…" : saveState === "error" ? "Save failed — will retry on next edit" : "All changes saved";

  return (
    <div className="flex h-dvh flex-col bg-neutral-50">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-neutral-200 bg-white px-4 py-2">
        <Link href="/dashboard" className="whitespace-nowrap text-sm text-neutral-500 hover:text-neutral-900">
          ← Dashboard
        </Link>
        <Input
          aria-label="Portfolio name"
          className="h-8 w-40 sm:w-56"
          value={title}
          onChange={(e) => {
            setSaveState("saving");
            setTitle(e.target.value);
          }}
        />
        <span
          role="status"
          className={clsx("hidden text-xs md:inline", saveState === "error" ? "text-red-600" : "text-neutral-400")}
        >
          {saveLabel}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={undo} disabled={past.length === 0} title="Undo (⌘Z)">
            Undo
          </Button>
          <Button size="sm" variant="ghost" onClick={redo} disabled={future.length === 0} title="Redo (⇧⌘Z)">
            Redo
          </Button>
          <div className="hidden gap-1 rounded-lg border border-neutral-200 p-1 lg:flex" role="radiogroup" aria-label="Preview width">
            {(["desktop", "tablet", "mobile"] as Device[]).map((d) => (
              <button
                key={d}
                role="radio"
                aria-checked={device === d}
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
          <ThemeToggle className="hidden sm:flex" />
          {pendingChanges && (
            <span
              className="hidden whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 sm:inline dark:bg-amber-950 dark:text-amber-300"
              title="Visitors still see the last published version."
            >
              Unpublished changes
            </span>
          )}
          {status === "published" && (
            <a
              href={`/u/${slug}`}
              target="_blank"
              rel="noreferrer"
              className={buttonClass({ variant: "outline", size: "sm", className: "hidden sm:inline-flex" })}
            >
              View live
            </a>
          )}
          <Button
            size="sm"
            onClick={publish}
            disabled={publishing || (status === "published" && !pendingChanges)}
            title={status === "published" && !pendingChanges ? "Your live site is up to date." : undefined}
          >
            {publishing
              ? "Working…"
              : status !== "published"
                ? "Publish"
                : pendingChanges
                  ? "Publish changes"
                  : "Published ✓"}
          </Button>
        </div>
        {publishError && <p className="w-full text-sm text-red-600">{publishError}</p>}
      </header>

      {/* Small screens: switch between editing and previewing. */}
      <div className="flex gap-1 border-b border-neutral-200 bg-white p-2 lg:hidden">
        {(["edit", "preview"] as const).map((p) => (
          <button
            key={p}
            onClick={() => setMobilePane(p)}
            className={clsx(
              "flex-1 rounded-md py-1.5 text-sm font-medium capitalize",
              mobilePane === p ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
            )}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div
          className={clsx(
            "w-full overflow-y-auto border-neutral-200 bg-white p-4 sm:p-6 lg:block lg:w-[440px] lg:shrink-0 lg:border-r",
            mobilePane === "preview" && "hidden"
          )}
        >
          <div className="mb-6 grid grid-cols-4 gap-1 rounded-lg border border-neutral-200 p-1" role="tablist">
            {(["content", "design", "publish", "history"] as Tab[]).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={clsx(
                  "rounded-md py-1.5 text-sm font-medium capitalize",
                  tab === t ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === "content" && <ProfileForm value={content} onChange={(next) => commit({ content: next })} />}

          {tab === "design" && (
            <div className="space-y-8">
              <div>
                <h3 className="mb-3 font-medium text-neutral-900">Theme</h3>
                <ThemePicker
                  value={design.themeId}
                  profile={content}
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
                <div className="flex gap-1 rounded-lg border border-neutral-200 p-1" role="radiogroup" aria-label="Portfolio appearance">
                  {(["light", "dark"] as const).map((m) => (
                    <button
                      key={m}
                      role="radio"
                      aria-checked={design.mode === m}
                      onClick={() => commit({ design: { ...design, mode: m } })}
                      className={clsx(
                        "flex-1 rounded-md py-1.5 text-sm font-medium",
                        design.mode === m ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
                      )}
                    >
                      {m === "light" ? "☀ Light" : "☾ Dark"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-medium text-neutral-900">Font</h3>
                <div className="grid grid-cols-2 gap-2">
                  {FONT_OPTIONS.map((f) => (
                    <button
                      key={f.name}
                      aria-pressed={design.fontFamily === f.name}
                      onClick={() => commit({ design: { ...design, fontFamily: f.name } })}
                      className={clsx(
                        "rounded-lg border p-3 text-left transition-colors",
                        design.fontFamily === f.name ? "border-neutral-900" : "border-neutral-200 hover:border-neutral-400"
                      )}
                    >
                      <span className="block text-lg text-neutral-900" style={{ fontFamily: f.stack }}>
                        Aa {f.name}
                      </span>
                      <span className="text-xs text-neutral-500">{f.sample}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-medium text-neutral-900">Accent color</h3>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    aria-label="Accent color"
                    value={design.accentColor}
                    onChange={(e) => commit({ design: { ...design, accentColor: e.target.value } })}
                    className="h-10 w-16 cursor-pointer rounded border border-neutral-300 bg-white"
                  />
                  <code className="text-sm text-neutral-600">{design.accentColor}</code>
                </div>
              </div>

              <div>
                <h3 className="mb-1 font-medium text-neutral-900">Sections</h3>
                <p className="mb-3 text-xs text-neutral-500">
                  Reorder or hide sections. Empty sections are skipped automatically.
                </p>
                <div className="space-y-2">
                  {design.sectionOrder.map((section, i) => {
                    const available = hasContent(content, section);
                    const hidden = design.hiddenSections.includes(section);
                    const pinned = section === "hero";
                    return (
                      <div
                        key={section}
                        className={clsx(
                          "flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2",
                          (!available || hidden) && "opacity-50"
                        )}
                      >
                        <span className="text-sm text-neutral-900">
                          {SECTION_LABELS[section]}
                          {!available && <span className="ml-2 text-xs text-neutral-500">(empty)</span>}
                          {pinned && <span className="ml-2 text-xs text-neutral-500">(always first)</span>}
                        </span>
                        <div className="flex items-center gap-1">
                          {!pinned && (
                            <>
                              <Button size="sm" variant="ghost" aria-label={`Move ${SECTION_LABELS[section]} up`} disabled={i <= 1} onClick={() => moveSection(section, -1)}>
                                ↑
                              </Button>
                              <Button size="sm" variant="ghost" aria-label={`Move ${SECTION_LABELS[section]} down`} disabled={i === design.sectionOrder.length - 1} onClick={() => moveSection(section, 1)}>
                                ↓
                              </Button>
                            </>
                          )}
                          <Button size="sm" variant="ghost" disabled={!available} onClick={() => toggleSection(section)}>
                            {hidden ? "Show" : "Hide"}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const theme = getTheme(design.themeId);
                  commit({
                    design: {
                      ...design,
                      mode: theme.defaultMode,
                      accentColor: theme.defaultAccent,
                      fontFamily: theme.fontFamily,
                    },
                  });
                }}
              >
                Reset to theme defaults
              </Button>
            </div>
          )}

          {tab === "publish" && (
            <PublishPanel
              portfolioId={portfolioId}
              status={status}
              pendingChanges={pendingChanges}
              busy={publishing}
              onUnpublish={unpublish}
              onDiscard={discardChanges}
              slug={slug}
              onSlugSaved={setSlug}
              initialCustomDomain={initialCustomDomain}
              appOrigin={appOrigin}
            />
          )}

          {tab === "history" && (
            <HistoryPanel
              portfolioId={portfolioId}
              onRestore={(v) => {
                commit({ content: normalizeProfile(v.content), design: normalizeDesign(v.design) });
                setTab("content");
              }}
            />
          )}
        </div>

        <div className={clsx("flex-1 overflow-auto bg-neutral-100 p-3 sm:p-8 lg:block", mobilePane === "edit" && "hidden")}>
          {pendingChanges && (
            <div
              className="mx-auto mb-3 flex w-fit gap-1 rounded-lg border border-neutral-200 bg-white p-1"
              role="radiogroup"
              aria-label="Preview version"
            >
              {(["draft", "live"] as const).map((v) => (
                <button
                  key={v}
                  role="radio"
                  aria-checked={(v === "live") === showingLive}
                  onClick={() => setPreviewVersion(v)}
                  className={clsx(
                    "rounded-md px-3 py-1 text-xs font-medium",
                    (v === "live") === showingLive ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
                  )}
                >
                  {v === "draft" ? "Your draft" : "Live site"}
                </button>
              ))}
            </div>
          )}
          <div
            className={clsx(
              "mx-auto overflow-hidden rounded-xl border border-neutral-300 bg-white shadow-sm transition-all",
              DEVICE_WIDTH[device]
            )}
          >
            {showingLive && live ? (
              <PortfolioView profile={live.content} design={live.design} />
            ) : (
              <PortfolioView profile={content} design={design} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PublishPanel({
  portfolioId,
  status,
  pendingChanges,
  busy,
  onUnpublish,
  onDiscard,
  slug: savedSlug,
  onSlugSaved,
  initialCustomDomain,
  appOrigin,
}: {
  portfolioId: string;
  status: string;
  pendingChanges: boolean;
  busy: boolean;
  onUnpublish: () => void;
  onDiscard: () => void;
  slug: string;
  onSlugSaved: (slug: string) => void;
  initialCustomDomain: string | null;
  appOrigin: string;
}) {
  const [slug, setSlug] = useState(savedSlug);
  const [domain, setDomain] = useState(initialCustomDomain ?? "");
  const [savedDomain, setSavedDomain] = useState(initialCustomDomain ?? "");
  const [message, setMessage] = useState<{ field: "slug" | "domain"; ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const url = `${appOrigin}/u/${savedSlug}`;

  async function save(field: "slug" | "domain") {
    const body = field === "slug" ? { slug } : { customDomain: domain };
    const res = await fetch(`/api/portfolios/${portfolioId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage({ field, ok: false, text: data.error ?? "Couldn't save." });
      return;
    }
    if (field === "slug") {
      onSlugSaved(data.portfolio.slug);
      setSlug(data.portfolio.slug);
    } else {
      setSavedDomain(data.portfolio.customDomain ?? "");
      setDomain(data.portfolio.customDomain ?? "");
    }
    setMessage({ field, ok: true, text: "Saved." });
  }

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: "My portfolio", url }).catch(() => {});
    } else {
      await copy();
    }
  }

  const msg = (field: "slug" | "domain") =>
    message?.field === field ? (
      <p className={clsx("mt-2 text-sm", message.ok ? "text-green-700 dark:text-green-400" : "text-red-600")}>{message.text}</p>
    ) : null;

  const published = status === "published";

  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-1 font-medium text-neutral-900">Status</h3>
        {!published && (
          <p className="text-sm text-neutral-600">
            Draft — only you can see it. Publish from the top bar to make your link work.
          </p>
        )}
        {published && !pendingChanges && (
          <p className="text-sm text-neutral-600">
            Live and up to date. New edits stay private until you publish them.
          </p>
        )}
        {published && pendingChanges && (
          <>
            <p className="text-sm text-neutral-600">
              Live, with unpublished changes. Visitors still see the last version you published —
              use <span className="font-medium">Publish changes</span> in the top bar to update it.
            </p>
            <Button size="sm" variant="outline" className="mt-3" onClick={onDiscard} disabled={busy}>
              Discard changes
            </Button>
          </>
        )}
      </div>

      <div>
        <h3 className="mb-1 font-medium text-neutral-900">Public link</h3>
        <p className="mb-3 text-xs text-neutral-500">
          {published ? "Anyone with the link can see your published version." : "Works once you publish."}
        </p>
        <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2">
          <span className="min-w-0 flex-1 truncate text-sm text-neutral-700">{url}</span>
        </div>
        <div className="mt-2 flex gap-2">
          <Button size="sm" variant="outline" onClick={copy}>
            {copied ? "Copied ✓" : "Copy link"}
          </Button>
          <Button size="sm" variant="outline" onClick={share} disabled={status !== "published"}>
            Share
          </Button>
        </div>
      </div>

      <div>
        <h3 className="mb-1 font-medium text-neutral-900">Custom URL</h3>
        <p className="mb-3 text-xs text-neutral-500">Lowercase letters, numbers and hyphens.</p>
        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap text-sm text-neutral-500">/u/</span>
          <Input
            aria-label="Custom URL slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
          />
          <Button size="sm" onClick={() => save("slug")} disabled={slug === savedSlug || !slug}>
            Save
          </Button>
        </div>
        {msg("slug")}
      </div>

      <div>
        <h3 className="mb-1 font-medium text-neutral-900">Custom domain</h3>
        <p className="mb-3 text-xs text-neutral-500">
          Point your domain&apos;s DNS (CNAME or A record) at wherever Portfolio OS is hosted, then
          connect it here. Domain ownership isn&apos;t verified yet — see the README before relying
          on this.
        </p>
        <div className="flex items-center gap-2">
          <Input aria-label="Custom domain" placeholder="yourname.com" value={domain} onChange={(e) => setDomain(e.target.value)} />
          <Button size="sm" onClick={() => save("domain")} disabled={domain === savedDomain}>
            {domain || !savedDomain ? "Connect" : "Remove"}
          </Button>
        </div>
        {msg("domain")}
      </div>

      {published && (
        <div className="border-t border-neutral-200 pt-6">
          <h3 className="mb-1 font-medium text-neutral-900">Unpublish</h3>
          <p className="mb-3 text-xs text-neutral-500">
            Takes your public page offline. Your draft is kept and you can publish again any time.
          </p>
          <Button size="sm" variant="outline" className="text-red-600" onClick={onUnpublish} disabled={busy}>
            Unpublish
          </Button>
        </div>
      )}
    </div>
  );
}

function HistoryPanel({ portfolioId, onRestore }: { portfolioId: string; onRestore: (v: Version) => void }) {
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/portfolios/${portfolioId}/versions`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => !cancelled && setVersions(d.versions))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [portfolioId]);

  if (error) return <p className="text-sm text-red-600">Couldn&apos;t load history.</p>;
  if (!versions) return <p className="text-sm text-neutral-500">Loading history…</p>;
  if (versions.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        No saved versions yet. A snapshot is kept every time you publish and at most every 10
        minutes while you edit.
      </p>
    );
  }

  return (
    <div>
      <p className="mb-3 text-xs text-neutral-500">
        Restoring loads a version into the editor — you can still undo it.
      </p>
      <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200">
        {versions.map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm text-neutral-900">
                {new Date(v.createdAt).toLocaleString()}
                {v.kind === "publish" && (
                  <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-950 dark:text-green-400">
                    Published
                  </span>
                )}
              </p>
              <p className="truncate text-xs text-neutral-500">
                {getTheme(v.design?.themeId ?? "minimal").name} · {v.content?.fullName || "Untitled"}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => onRestore(v)}>
              Restore
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
