"use client";

import { useEffect, useRef, useState } from "react";
import { signIn } from "next-auth/react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import type { ProfileContent } from "@/lib/types";

export type ImportWarning = { field: string; value: string; reason: string };
export type ImportResult = {
  source: "file" | "text" | "github";
  profile: Partial<ProfileContent>;
  warnings: ImportWarning[];
  engine?: string;
  cached?: boolean;
  repoCount?: number;
};

type Mode = "file" | "text" | "github";

const TABS: { id: Mode; label: string; hint: string }[] = [
  { id: "file", label: "Resume file", hint: "PDF or Word" },
  { id: "text", label: "LinkedIn / paste", hint: "Copy & paste" },
  { id: "github", label: "GitHub", hint: "Your repos" },
];

/**
 * The three ways to bring someone's details in. Used both when creating a
 * portfolio and from the editor ("Update from…"), so the experience is the
 * same everywhere.
 */
export default function ImportSources({
  onResult,
  compact = false,
  only,
}: {
  onResult: (r: ImportResult) => void;
  compact?: boolean;
  /** Show just one source, without the tabs (used by the step-by-step setup). */
  only?: Mode;
}) {
  const [mode, setMode] = useState<Mode>(only ?? "file");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [text, setText] = useState("");
  const [username, setUsername] = useState("");
  const [linkedLogin, setLinkedLogin] = useState<string | null>(null);
  const [githubSignInEnabled, setGithubSignInEnabled] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/import/github")
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => {
        setGithubSignInEnabled(Boolean(b?.signInEnabled));
        if (b?.login) {
          setLinkedLogin(b.login);
          setUsername((u) => u || b.login);
        }
      })
      .catch(() => {});
  }, []);

  async function send(source: Mode, req: () => Promise<Response>) {
    setBusy(true);
    setError(null);
    try {
      const res = await req();
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Something went wrong. Try again.");
        return;
      }
      onResult({ source, profile: body.profile, warnings: body.warnings ?? [], engine: body.engine, cached: body.cached, repoCount: body.repoCount });
    } catch {
      setError("Couldn't connect. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  const uploadFile = (file: File) => {
    const form = new FormData();
    form.append("file", file);
    send("file", () => fetch("/api/upload", { method: "POST", body: form }));
  };

  const importText = () =>
    send("text", () =>
      fetch("/api/import/text", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) })
    );

  const importGitHub = () =>
    send("github", () =>
      fetch("/api/import/github", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username }) })
    );

  return (
    <div>
      <div role="tablist" className={clsx("mb-4 grid grid-cols-3 gap-1 rounded-lg border border-neutral-200 bg-white p-1", only && "hidden")}>
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={mode === t.id}
            onClick={() => {
              setMode(t.id);
              setError(null);
            }}
            className={clsx(
              "rounded-md px-2 py-1.5 text-sm font-medium",
              mode === t.id ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
            )}
          >
            {t.label}
            {!compact && <span className={clsx("block text-[11px] font-normal", mode === t.id ? "text-neutral-300" : "text-neutral-400")}>{t.hint}</span>}
          </button>
        ))}
      </div>

      {mode === "file" && (
        <Card
          className={clsx("flex flex-col items-center justify-center gap-4 text-center transition-colors", compact ? "p-8" : "p-14", dragOver && "border-neutral-900 bg-neutral-50")}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) uploadFile(file);
          }}
        >
          <h2 className="text-lg font-medium text-neutral-900">Drop your resume here</h2>
          <p className="max-w-sm text-sm text-neutral-600">
            PDF or Word (.docx), up to 8 MB. Your LinkedIn profile works too: on LinkedIn open your profile →{" "}
            <strong>More</strong> → <strong>Save to PDF</strong>, then drop that file here.
          </p>
          <input
            ref={fileInput}
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadFile(file);
              e.target.value = "";
            }}
          />
          <Button onClick={() => fileInput.current?.click()} disabled={busy}>
            {busy ? "Reading your resume…" : "Choose file"}
          </Button>
        </Card>
      )}

      {mode === "text" && (
        <Card className={compact ? "p-5" : "p-8"}>
          <h2 className="text-lg font-medium text-neutral-900">Paste your LinkedIn profile or resume</h2>
          <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-sm text-neutral-600">
            <li>Open your LinkedIn profile (or your resume) in another tab.</li>
            <li>
              Select everything: <kbd className="rounded border px-1 text-xs">Ctrl</kbd>+<kbd className="rounded border px-1 text-xs">A</kbd> (
              <kbd className="rounded border px-1 text-xs">⌘</kbd>+<kbd className="rounded border px-1 text-xs">A</kbd> on Mac), then copy.
            </li>
            <li>Paste it below. Messy is fine — we ignore buttons and menus.</li>
          </ol>
          <Textarea
            className="mt-4 font-mono text-xs"
            rows={compact ? 7 : 10}
            placeholder="Paste here…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-xs text-neutral-500">{text.trim() ? `${text.trim().split(/\s+/).length} words` : ""}</span>
            <Button onClick={importText} disabled={busy || !text.trim()}>
              {busy ? "Reading…" : "Get my details"}
            </Button>
          </div>
        </Card>
      )}

      {mode === "github" && (
        <Card className={compact ? "p-5" : "p-8"}>
          <h2 className="text-lg font-medium text-neutral-900">Bring in your GitHub projects</h2>
          <p className="mt-2 text-sm text-neutral-600">
            We read your public profile and repositories — names, descriptions, languages and links — and add your best
            projects. Nothing is posted to GitHub.
          </p>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              importGitHub();
            }}
          >
            <Input placeholder="GitHub username, e.g. octocat" value={username} onChange={(e) => setUsername(e.target.value)} aria-label="GitHub username" />
            <Button type="submit" disabled={busy || !username.trim()}>
              {busy ? "Fetching…" : "Import"}
            </Button>
          </form>
          {linkedLogin ? (
            <p className="mt-2 text-xs text-neutral-500">Connected as @{linkedLogin}.</p>
          ) : (
            githubSignInEnabled && (
              <p className="mt-2 text-xs text-neutral-500">
                Or{" "}
                <button type="button" className="underline" onClick={() => signIn("github", { callbackUrl: window.location.href })}>
                  connect your GitHub account
                </button>{" "}
                so we remember it (use the same email as this account).
              </p>
            )
          )}
        </Card>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

/** What we found, and what we deliberately left out because it wasn't in their document. */
export function ImportReport({ result }: { result: ImportResult }) {
  const p = result.profile;
  const counts = [
    [p.experience?.length, "job"],
    [p.education?.length, "school"],
    [p.projects?.length, "project"],
    [p.skills?.reduce((n, g) => n + g.skills.length, 0), "skill"],
    [p.achievements?.length, "award/certificate"],
  ].filter(([n]) => n) as [number, string][];
  const found = counts.map(([n, w]) => `${n} ${w}${n === 1 ? "" : "s"}`).join(", ");

  return (
    <div className="mb-4 space-y-2">
      <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
        {result.source === "github"
          ? `Imported from GitHub${result.repoCount !== undefined ? ` (${result.repoCount} public repos)` : ""}: ${found || "nothing new"}.`
          : found
            ? `Found ${found}. Everything below is copied from your ${result.source === "file" ? "file" : "text"} — please check it.`
            : "We couldn't find much structure in that. Fill in the gaps below, or try another source."}
      </p>
      {result.warnings.length > 0 && (
        <details className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          <summary className="cursor-pointer">
            We left out {result.warnings.length} item{result.warnings.length === 1 ? "" : "s"} we couldn&apos;t verify against your document
          </summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
            {result.warnings.slice(0, 30).map((w, i) => (
              <li key={i}>
                <span className="font-medium">{w.field}:</span> “{w.value}” — {w.reason}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
