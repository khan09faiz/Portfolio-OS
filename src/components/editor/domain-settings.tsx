"use client";

import { useState } from "react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DomainState } from "@/lib/domain-verification";

type Busy = "connect" | "verify" | "cancel" | "remove" | null;

/**
 * Connect a custom domain: the owner enters it, adds a DNS TXT record we
 * generate, and clicks Verify. Only verified domains serve the portfolio.
 */
export default function DomainSettings({
  portfolioId,
  initial,
  appHost,
}: {
  portfolioId: string;
  initial: DomainState;
  appHost: string;
}) {
  const [state, setState] = useState(initial);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function call(kind: Exclude<Busy, null>, method: "POST" | "DELETE", path: string, body?: object) {
    setBusy(kind);
    setMessage(null);
    try {
      const res = await fetch(`/api/portfolios/${portfolioId}/domain${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ ok: false, text: data.error ?? "Something went wrong. Try again." });
        return null;
      }
      setState(data.domain);
      return data.domain as DomainState;
    } catch {
      setMessage({ ok: false, text: "Couldn't reach the server. Check your connection." });
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function connect() {
    if (await call("connect", "POST", "", { domain: input })) setInput("");
  }

  async function verify() {
    const next = await call("verify", "POST", "/verify");
    if (next?.customDomain) {
      setMessage({ ok: true, text: `Verified — ${next.customDomain} now shows your published portfolio.` });
    }
  }

  async function remove() {
    if (!window.confirm(`Disconnect ${state.customDomain}? It will stop showing your portfolio.`)) return;
    await call("remove", "DELETE", "", { target: "connected" });
  }

  return (
    <div>
      <h3 className="mb-1 font-medium text-neutral-900">Custom domain</h3>
      <p className="mb-3 text-xs text-neutral-500">
        Show your published portfolio at your own domain. You&apos;ll prove you own it by adding a
        DNS record.
      </p>

      {state.customDomain && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-neutral-200 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-neutral-900">{state.customDomain}</p>
            <p className="text-xs text-green-700 dark:text-green-400">✓ Verified and connected</p>
          </div>
          <Button size="sm" variant="ghost" className="text-red-600" onClick={remove} disabled={busy !== null}>
            {busy === "remove" ? "Removing…" : "Remove"}
          </Button>
        </div>
      )}

      {state.pendingDomain && state.record ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/40">
          <p className="text-sm font-medium text-neutral-900">Verify {state.pendingDomain}</p>
          <ol className="mt-2 list-decimal space-y-3 pl-4 text-xs text-neutral-600">
            <li>
              Point it at Portfolio OS: a <span className="font-semibold">CNAME</span> record to{" "}
              <code className="rounded bg-white px-1 text-neutral-900">{appHost}</code> (or, for a root
              domain, an A/ALIAS record your host gives you).
            </li>
            <li>
              Add a <span className="font-semibold">TXT</span> record:
              <CopyField label="Name" value={state.record.name} />
              <CopyField label="Value" value={state.record.value} />
            </li>
            <li>Click Verify. DNS changes usually show up within minutes, but can take longer.</li>
          </ol>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={verify} disabled={busy !== null}>
              {busy === "verify" ? "Checking DNS…" : "Verify"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => call("cancel", "DELETE", "", { target: "pending" })} disabled={busy !== null}>
              Cancel
            </Button>
          </div>
          {state.customDomain && (
            <p className="mt-2 text-xs text-neutral-500">
              {state.customDomain} keeps working until {state.pendingDomain} is verified.
            </p>
          )}
        </div>
      ) : (
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            connect();
          }}
        >
          <Input aria-label="Custom domain" placeholder="yourname.com" value={input} onChange={(e) => setInput(e.target.value)} />
          <Button size="sm" type="submit" disabled={!input.trim() || busy !== null}>
            {busy === "connect" ? "Connecting…" : state.customDomain ? "Switch" : "Connect"}
          </Button>
        </form>
      )}

      {message && (
        <p role="status" className={clsx("mt-2 text-sm", message.ok ? "text-green-700 dark:text-green-400" : "text-red-600")}>
          {message.text}
        </p>
      )}
    </div>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-1.5 flex items-start gap-2">
      <span className="w-10 shrink-0 py-1 text-neutral-500">{label}</span>
      <code className="min-w-0 flex-1 break-all rounded bg-white px-1.5 py-1 text-neutral-900">
        {value}
      </code>
      <button
        type="button"
        className="shrink-0 py-1 text-neutral-600 underline-offset-2 hover:underline"
        aria-label={`Copy ${label.toLowerCase()}`}
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
