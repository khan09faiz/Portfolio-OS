"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import ImportSources, { ImportReport, type ImportResult } from "@/components/import/import-sources";
import { describeMerge, mergeProfiles } from "@/lib/extract/merge";
import type { ProfileContent } from "@/lib/types";

/**
 * "Got a new job / new resume?" — import from any source and merge into the
 * live portfolio. Existing text is never overwritten; new jobs, schools,
 * projects and skills are added. One click to apply, and Undo reverts it.
 */
export default function UpdateFromSource({
  content,
  onApply,
}: {
  content: ProfileContent;
  onApply: (next: ProfileContent) => void;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const preview = result ? mergeProfiles(content, result.profile) : null;
  const nothingNew = preview ? Object.keys(preview.summary.added).length === 0 && preview.summary.skillsAdded.length === 0 && preview.summary.updated === 0 : false;

  function close() {
    setOpen(false);
    setResult(null);
  }

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-neutral-300 px-4 py-3">
        <div className="text-sm">
          <p className="font-medium text-neutral-900">New job, skills or projects?</p>
          <p className="text-xs text-neutral-500">{done ?? "Update from a newer resume, LinkedIn or GitHub — we only add what's new."}</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => { setOpen(true); setDone(null); }}>
          Update from…
        </Button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Update portfolio from a source">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-medium text-neutral-900">Update your portfolio</h3>
              <button onClick={close} className="text-sm text-neutral-500 hover:text-neutral-900" aria-label="Close">
                ✕
              </button>
            </div>

            {!result || !preview ? (
              <ImportSources compact onResult={setResult} />
            ) : (
              <>
                <ImportReport result={result} />
                <p className="rounded-lg border border-neutral-200 px-4 py-3 text-sm text-neutral-800">
                  {nothingNew ? "Everything here is already in your portfolio." : describeMerge(preview.summary)}
                  {preview.summary.skillsAdded.length > 0 && (
                    <span className="mt-1 block text-xs text-neutral-500">New skills: {preview.summary.skillsAdded.join(", ")}</span>
                  )}
                </p>
                <p className="mt-2 text-xs text-neutral-500">Your existing text stays as it is. You can undo this with one click.</p>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setResult(null)}>
                    Back
                  </Button>
                  <Button
                    size="sm"
                    disabled={nothingNew}
                    onClick={() => {
                      onApply(preview.profile);
                      setDone(describeMerge(preview.summary));
                      close();
                    }}
                  >
                    Add to my portfolio
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
