"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import ProfileForm from "@/components/profile/profile-form";
import ThemePicker from "@/components/profile/theme-picker";
import ThemeToggle from "@/components/ui/theme-toggle";
import { EMPTY_PROFILE, type ProfileContent } from "@/lib/types";

type Step = "source" | "review" | "theme";
type SourceMode = "upload" | "linkedin";

export default function NewPortfolioPage() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("source");
  const [sourceMode, setSourceMode] = useState<SourceMode>("upload");
  const [profile, setProfile] = useState<ProfileContent>(EMPTY_PROFILE);
  const [themeId, setThemeId] = useState("minimal");
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [linkedinText, setLinkedinText] = useState("");
  const [importingText, setImportingText] = useState(false);

  async function handleFile(file: File) {
    setUploading(true);
    setNotice(null);
    const formData = new FormData();
    formData.append("file", file);

    let res: Response, body: { error?: string; profile?: Partial<ProfileContent>; usedAI?: boolean };
    try {
      res = await fetch("/api/upload", { method: "POST", body: formData });
      body = await res.json();
    } catch {
      setUploading(false);
      setNotice("Upload failed — check your connection and try again.");
      return;
    }
    setUploading(false);

    if (!res.ok) {
      setNotice(body.error ?? "Could not process that file.");
      return;
    }

    setProfile({ ...EMPTY_PROFILE, ...body.profile });
    setNotice(
      body.usedAI
        ? "Extracted your details with AI. Review and correct anything below."
        : "AI extraction isn't configured, so we pulled what we could (name, email, links). Please fill in the rest manually."
    );
    setStep("review");
  }

  async function handleLinkedinImport() {
    setImportingText(true);
    setNotice(null);
    let res: Response, body: { error?: string; profile?: Partial<ProfileContent>; usedAI?: boolean };
    try {
      res = await fetch("/api/import/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: linkedinText }),
      });
      body = await res.json();
    } catch {
      setImportingText(false);
      setNotice("Import failed — check your connection and try again.");
      return;
    }
    setImportingText(false);

    if (!res.ok) {
      setNotice(body.error ?? "Could not process that text.");
      return;
    }

    setProfile({ ...EMPTY_PROFILE, ...body.profile });
    setNotice(
      body.usedAI
        ? "Extracted your details with AI. Review and correct anything below."
        : "AI extraction isn't configured, so we pulled what we could (name, email, links). Please fill in the rest manually."
    );
    setStep("review");
  }

  async function createPortfolio() {
    setCreating(true);
    try {
      const res = await fetch("/api/portfolios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: profile.fullName || "Untitled Portfolio", themeId, content: profile }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not create portfolio.");
      router.push(`/portfolio/${body.portfolio.id}/edit`);
    } catch (err) {
      setCreating(false);
      setNotice(err instanceof Error ? err.message : "Could not create portfolio.");
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-6">
          <span className="whitespace-nowrap text-lg font-semibold tracking-tight">Portfolio OS</span>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/dashboard" className="text-sm text-neutral-500 hover:text-neutral-900">
              Cancel
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        <div className="mb-8 flex items-center gap-2 text-sm text-neutral-500">
          {(["source", "review", "theme"] as Step[]).map((s, i) => (
            <span key={s} className={step === s ? "font-medium text-neutral-900" : ""}>
              {i > 0 && <span className="mx-2">→</span>}
              {i + 1}. {s === "source" ? "Upload" : s === "review" ? "Review" : "Theme"}
            </span>
          ))}
        </div>

        {step === "source" && (
          <div>
            <div className="mb-4 flex gap-1 rounded-lg border border-neutral-200 bg-white p-1">
              {(["upload", "linkedin"] as SourceMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setSourceMode(m)}
                  className={
                    "flex-1 rounded-md py-1.5 text-sm font-medium " +
                    (sourceMode === m
                      ? "bg-neutral-900 text-white"
                      : "text-neutral-600 hover:bg-neutral-100")
                  }
                >
                  {m === "upload" ? "Upload resume" : "From LinkedIn"}
                </button>
              ))}
            </div>

            {sourceMode === "upload" && (
              <Card
                className={
                  "flex flex-col items-center justify-center gap-4 p-16 text-center transition-colors " +
                  (dragOver ? "border-neutral-900 bg-neutral-50" : "")
                }
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFile(file);
                }}
              >
                <h2 className="text-lg font-medium text-neutral-900">Upload your resume</h2>
                <p className="max-w-sm text-sm text-neutral-600">
                  Drag and drop a PDF or DOCX resume, or choose a file. We&apos;ll extract your
                  details automatically — you can always edit them next.
                </p>
                <input
                  ref={fileInput}
                  type="file"
                  accept=".pdf,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFile(file);
                  }}
                />
                <Button onClick={() => fileInput.current?.click()} disabled={uploading}>
                  {uploading ? "Processing…" : "Choose file"}
                </Button>
                {notice && <p className="text-sm text-red-600">{notice}</p>}
                <button
                  className="text-sm text-neutral-500 underline-offset-2 hover:underline"
                  onClick={() => setStep("review")}
                >
                  Or enter my details manually
                </button>
              </Card>
            )}

            {sourceMode === "linkedin" && (
              <Card className="p-8">
                <h2 className="text-lg font-medium text-neutral-900">Import from LinkedIn</h2>
                <p className="mt-2 text-sm text-neutral-600">
                  LinkedIn doesn&apos;t let apps like this one pull your profile automatically.
                  The reliable way in: open your LinkedIn profile → <strong>More</strong> →{" "}
                  <strong>Save to PDF</strong>, then upload that PDF on the{" "}
                  <button
                    className="underline"
                    onClick={() => setSourceMode("upload")}
                  >
                    Upload resume
                  </button>{" "}
                  tab. Or paste your profile&apos;s text below (select-all on your profile page,
                  copy, paste here) and we&apos;ll extract it the same way.
                </p>
                <Textarea
                  className="mt-4"
                  rows={8}
                  placeholder="Paste your LinkedIn profile text here…"
                  value={linkedinText}
                  onChange={(e) => setLinkedinText(e.target.value)}
                />
                {notice && <p className="mt-2 text-sm text-red-600">{notice}</p>}
                <div className="mt-4 flex justify-end">
                  <Button onClick={handleLinkedinImport} disabled={importingText || !linkedinText.trim()}>
                    {importingText ? "Processing…" : "Extract my details"}
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}

        {step === "review" && (
          <div>
            {notice && (
              <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                {notice}
              </p>
            )}
            <ProfileForm value={profile} onChange={setProfile} />
            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={() => setStep("source")}>Back</Button>
              <div className="flex items-center gap-3">
                {!profile.fullName && <span className="text-xs text-neutral-500">Add your name to continue</span>}
                <Button onClick={() => { setNotice(null); setStep("theme"); }} disabled={!profile.fullName}>
                  Continue
                </Button>
              </div>
            </div>
          </div>
        )}

        {step === "theme" && (
          <div>
            <h2 className="mb-4 text-lg font-medium text-neutral-900">Choose a theme</h2>
            <ThemePicker value={themeId} onChange={setThemeId} profile={profile} />
            {creating === false && notice && step === "theme" && (
              <p className="mt-4 text-sm text-red-600">{notice}</p>
            )}
            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={() => setStep("review")}>Back</Button>
              <Button onClick={createPortfolio} disabled={creating}>
                {creating ? "Creating…" : "Create portfolio"}
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
