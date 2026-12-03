"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

const PRESETS = [
  "Improve this and make it more professional",
  "Make this more concise",
  "Make this suitable for software engineering job applications",
  "Highlight impact and results more clearly",
];

export default function AiRewriteButton({
  text,
  onApply,
  label = "Improve with AI",
}: {
  text: string;
  onApply: (next: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [instruction, setInstruction] = useState(PRESETS[0]);
  const [loading, setLoading] = useState(false);
  const [proposed, setProposed] = useState<string | null>(null);
  const [usedAI, setUsedAI] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (!text.trim()) {
      setError("There's nothing here yet to improve — write something first.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/ai/rewrite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instruction, text }),
    });
    const body = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(body.error ?? "Something went wrong.");
      return;
    }
    setUsedAI(body.usedAI);
    setProposed(body.data);
  }

  function accept() {
    if (proposed) onApply(proposed);
    close();
  }

  function close() {
    setOpen(false);
    setProposed(null);
    setError(null);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs font-medium text-indigo-600 underline-offset-2 hover:underline dark:text-indigo-400"
      >
        ✨ {label}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="font-medium text-neutral-900">{label}</h3>

            {!proposed ? (
              <>
                <div className="mt-4 flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p}
                      onClick={() => setInstruction(p)}
                      className={
                        "rounded-full border px-3 py-1 text-xs " +
                        (instruction === p
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-300 text-neutral-600 hover:border-neutral-500")
                      }
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <Textarea
                  className="mt-3"
                  rows={2}
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                />
                <p className="mt-3 text-xs font-medium uppercase tracking-wide text-neutral-400">
                  Current text
                </p>
                <p className="mt-1 max-h-32 overflow-y-auto rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">
                  {text}
                </p>
                {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={close}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={run} disabled={loading}>
                    {loading ? "Thinking…" : "Generate"}
                  </Button>
                </div>
              </>
            ) : (
              <>
                {!usedAI && (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    AI isn&apos;t configured for this app, so nothing was changed. Add an
                    OPENAI_API_KEY to enable rewriting.
                  </p>
                )}
                <p className="mt-4 text-xs font-medium uppercase tracking-wide text-neutral-400">
                  Proposed text
                </p>
                <p className="mt-1 max-h-48 overflow-y-auto rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-neutral-800 dark:border-indigo-900 dark:bg-indigo-950/50">
                  {proposed}
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setProposed(null)}>
                    Back
                  </Button>
                  <Button variant="outline" size="sm" onClick={close}>
                    Reject
                  </Button>
                  <Button size="sm" onClick={accept} disabled={!usedAI}>
                    Accept
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
