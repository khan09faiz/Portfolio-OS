"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Button, buttonClass } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { ReadinessCheck } from "@/lib/deploy/readiness";

type Info = {
  checks: ReadinessCheck[];
  emailVerified: boolean;
  accountEmail: string;
  otherLive: { id: string; title: string; slug: string } | null;
  live: { url: string; deployedAt: string; hasChanges: boolean } | null;
  defaults: {
    slug: string;
    contactEmail: string;
    show: { email: boolean; phone: boolean; location: boolean };
    hasPhone: boolean;
    hasLocation: boolean;
  };
};
type Progress = { status: string; step: string | null; error: string | null; steps: { id: string; label: string }[]; url: string | null };
type View = "loading" | "checklist" | "details" | "verify" | "progress" | "done" | "error";

/**
 * One-click deploy. Asks only for what can't be inferred (site address and
 * what contact details to show), verifies the email once, then shows the
 * background deploy's progress.
 */
export default function DeployDialog({
  portfolioId,
  appOrigin,
  onClose,
  onDeployed,
}: {
  portfolioId: string;
  appOrigin: string;
  onClose: () => void;
  onDeployed: (slug: string) => void;
}) {
  const [view, setView] = useState<View>("loading");
  const [info, setInfo] = useState<Info | null>(null);
  const [slug, setSlug] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [show, setShow] = useState({ email: true, phone: false, location: false });
  const [replaceOther, setReplaceOther] = useState(false);
  const [fieldError, setFieldError] = useState<{ field?: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [copied, setCopied] = useState(false);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);

  const apply = useCallback((data: Info | null) => {
    if (!data) {
      setFieldError({ text: "Couldn't load deploy settings. Refresh and try again." });
      setView("error");
      return;
    }
    setInfo(data);
    setSlug(data.defaults.slug);
    setContactEmail(data.defaults.contactEmail);
    setShow(data.defaults.show);
    setView(data.checks.every((c) => c.ok || !c.required) ? "details" : "checklist");
  }, []);

  const load = useCallback(
    () =>
      fetch(`/api/portfolios/${portfolioId}/deploy`)
        .then((res) => (res.ok ? (res.json() as Promise<Info>) : null))
        .catch(() => null)
        .then(apply),
    [portfolioId, apply]
  );

  useEffect(() => {
    load();
    const timer = poll;
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [load]);

  const reload = () => {
    setView("loading");
    load();
  };

  async function startDeploy() {
    setBusy(true);
    setFieldError(null);
    const res = await fetch(`/api/portfolios/${portfolioId}/deploy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, contactEmail, show, replaceOther }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.status === 403 && body.code === "verify") {
      setView("verify");
      return;
    }
    if (!res.ok) {
      if (body.code === "not_ready") return reload();
      setFieldError({ field: body.field ?? (body.code === "has_live" ? "replace" : undefined), text: body.error ?? "Couldn't start the deploy." });
      return;
    }
    setView("progress");
    watch(body.deploymentId);
  }

  function watch(id: string) {
    const tick = async () => {
      const res = await fetch(`/api/deployments/${id}`);
      if (!res.ok) return;
      const p = (await res.json()) as Progress;
      setProgress(p);
      if (p.status === "live" || p.status === "failed") {
        if (poll.current) clearInterval(poll.current);
        if (p.status === "live") {
          onDeployed(slug);
          setView("done");
        } else {
          setFieldError({ text: p.error ?? "The deploy failed." });
          setView("error");
        }
      }
    };
    tick();
    poll.current = setInterval(tick, 700);
  }

  async function sendCode() {
    setBusy(true);
    setFieldError(null);
    const res = await fetch("/api/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "send" }) });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (body.verified) return startDeploy();
    if (!res.ok) return setFieldError({ text: body.error ?? "Couldn't send the code." });
    setCodeSent(true);
  }

  async function confirmCode() {
    setBusy(true);
    setFieldError(null);
    const res = await fetch("/api/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "confirm", code }) });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setFieldError({ text: body.error ?? "That code didn't work." });
    setInfo((i) => (i ? { ...i, emailVerified: true } : i));
    startDeploy();
  }

  const liveUrl = progress?.url ?? `${appOrigin}/u/${slug}`;
  const required = info?.checks.filter((c) => c.required) ?? [];
  const tips = info?.checks.filter((c) => !c.required && !c.ok) ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="deploy-title">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="deploy-title" className="text-lg font-semibold text-neutral-900">
            {view === "done" ? "You're live 🎉" : info?.live ? "Update your site" : "Put your portfolio online"}
          </h2>
          {view !== "progress" && (
            <button onClick={onClose} className="text-sm text-neutral-500 hover:text-neutral-900" aria-label="Close">
              ✕
            </button>
          )}
        </div>

        {view === "loading" && <p className="py-8 text-center text-sm text-neutral-500">Checking your portfolio…</p>}

        {view === "checklist" && info && (
          <>
            <p className="text-sm text-neutral-600">Almost there. Finish these and you can deploy:</p>
            <ul className="mt-4 space-y-2">
              {required.map((c) => (
                <li key={c.id} className="flex gap-3 text-sm">
                  <span aria-hidden className={c.ok ? "text-green-600" : "text-red-500"}>{c.ok ? "✓" : "✗"}</span>
                  <span>
                    <span className={c.ok ? "text-neutral-500" : "font-medium text-neutral-900"}>{c.label}</span>
                    {!c.ok && c.fix && <span className="block text-xs text-neutral-500">{c.fix}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={reload}>Check again</Button>
              <Button size="sm" onClick={onClose}>Go finish it</Button>
            </div>
          </>
        )}

        {view === "details" && info && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!info.emailVerified) setView("verify");
              else startDeploy();
            }}
            className="space-y-5"
          >
            <div>
              <Label htmlFor="dp-slug">Your site address</Label>
              <div className="flex items-center rounded-lg border border-neutral-300 focus-within:border-neutral-900 focus-within:ring-1 focus-within:ring-neutral-900">
                <span className="whitespace-nowrap pl-3 text-sm text-neutral-500">{appOrigin.replace(/^https?:\/\//, "")}/u/</span>
                <input
                  id="dp-slug"
                  className="h-10 min-w-0 flex-1 rounded-r-lg bg-transparent pr-3 text-sm text-neutral-900 outline-none"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-{2,}/g, "-"))}
                  maxLength={60}
                  required
                />
              </div>
              {fieldError?.field === "slug" && <p className="mt-1 text-xs text-red-600">{fieldError.text}</p>}
            </div>

            <fieldset>
              <legend className="mb-2 text-xs font-medium text-neutral-600">What visitors can see</legend>
              <label className="flex items-center gap-2 text-sm text-neutral-800">
                <input type="checkbox" checked={show.email} onChange={(e) => setShow({ ...show, email: e.target.checked })} />
                Show a contact email
              </label>
              {show.email && (
                <div className="ml-6 mt-2">
                  <Input type="email" aria-label="Contact email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="you@example.com" />
                  <p className="mt-1 text-xs text-neutral-500">Tip: use a work or public email rather than a private one.</p>
                  {fieldError?.field === "contactEmail" && <p className="mt-1 text-xs text-red-600">{fieldError.text}</p>}
                </div>
              )}
              {info.defaults.hasLocation && (
                <label className="mt-2 flex items-center gap-2 text-sm text-neutral-800">
                  <input type="checkbox" checked={show.location} onChange={(e) => setShow({ ...show, location: e.target.checked })} />
                  Show my location
                </label>
              )}
              {info.defaults.hasPhone && (
                <label className="mt-2 flex items-center gap-2 text-sm text-neutral-800">
                  <input type="checkbox" checked={show.phone} onChange={(e) => setShow({ ...show, phone: e.target.checked })} />
                  Show my phone number <span className="text-xs text-neutral-500">(hidden by default — anyone can see it)</span>
                </label>
              )}
            </fieldset>

            {info.otherLive && (
              <label className="flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                <input type="checkbox" checked={replaceOther} onChange={(e) => setReplaceOther(e.target.checked)} className="mt-1" />
                <span>
                  Each account can have one live site. Replace “{info.otherLive.title}” (/u/{info.otherLive.slug}) with this one?
                </span>
              </label>
            )}

            {tips.length > 0 && (
              <details className="text-sm text-neutral-600">
                <summary className="cursor-pointer text-xs">Optional: {tips.length} way{tips.length === 1 ? "" : "s"} to make it even better</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                  {tips.map((t) => (
                    <li key={t.id}>{t.label} — {t.fix}</li>
                  ))}
                </ul>
              </details>
            )}

            {fieldError && !fieldError.field && <p className="text-sm text-red-600">{fieldError.text}</p>}
            {fieldError?.field === "replace" && <p className="text-sm text-red-600">Tick the box above to replace your current site.</p>}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={busy || (Boolean(info.otherLive) && !replaceOther)}>
                {busy ? "Starting…" : info.live ? "Update site" : "Deploy"}
              </Button>
            </div>
          </form>
        )}

        {view === "verify" && info && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              One-time check so sites can&apos;t be created by bots or with someone else&apos;s email. We&apos;ll send a
              6-digit code to <strong>{info.accountEmail}</strong>.
            </p>
            {!codeSent ? (
              <Button onClick={sendCode} disabled={busy}>{busy ? "Sending…" : "Send code"}</Button>
            ) : (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  confirmCode();
                }}
              >
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  aria-label="6-digit code"
                  placeholder="123456"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  className="max-w-[10rem] tracking-[0.3em]"
                />
                <Button type="submit" disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Confirm & deploy"}</Button>
              </form>
            )}
            {codeSent && (
              <button className="text-xs text-neutral-500 underline" onClick={sendCode} disabled={busy}>
                Didn&apos;t get it? Send again
              </button>
            )}
            {fieldError && <p className="text-sm text-red-600">{fieldError.text}</p>}
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={() => setView("details")}>Back</Button>
            </div>
          </div>
        )}

        {view === "progress" && (
          <ol className="space-y-3 py-2">
            {(progress?.steps ?? []).map((s, i) => {
              const current = progress?.steps.findIndex((x) => x.id === progress.step) ?? -1;
              const state = progress?.status === "live" || i < current ? "done" : i === current ? "active" : "todo";
              return (
                <li key={s.id} className="flex items-center gap-3 text-sm">
                  <span
                    aria-hidden
                    className={clsx(
                      "flex h-5 w-5 items-center justify-center rounded-full text-[11px]",
                      state === "done" && "bg-green-600 text-white",
                      state === "active" && "animate-pulse bg-neutral-900 text-white",
                      state === "todo" && "bg-neutral-200 text-neutral-500"
                    )}
                  >
                    {state === "done" ? "✓" : i + 1}
                  </span>
                  <span className={state === "todo" ? "text-neutral-400" : "text-neutral-900"}>{s.label}</span>
                </li>
              );
            })}
            {!progress && <li className="text-sm text-neutral-500">Starting…</li>}
          </ol>
        )}

        {view === "done" && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">Your portfolio is online. Share it on LinkedIn, in your email signature, or on your resume.</p>
            <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2">
              <a href={liveUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sm font-medium text-neutral-900 underline-offset-2 hover:underline">
                {liveUrl}
              </a>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  await navigator.clipboard.writeText(liveUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? "Copied ✓" : "Copy"}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={liveUrl} target="_blank" rel="noreferrer" className={buttonClass({ size: "sm" })}>Open my site</a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(liveUrl)}`}
                target="_blank"
                rel="noreferrer"
                className={buttonClass({ size: "sm", variant: "outline" })}
              >
                Share on LinkedIn
              </a>
              <Link href={`/portfolio/${portfolioId}/analytics`} className={buttonClass({ size: "sm", variant: "outline" })}>
                See visitors
              </Link>
            </div>
            <p className="text-xs text-neutral-500">Editing later won&apos;t change your live site until you click “Update site”.</p>
          </div>
        )}

        {view === "error" && (
          <div className="space-y-4">
            <p className="text-sm text-red-600">{fieldError?.text}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
              <Button size="sm" onClick={reload}>Try again</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
