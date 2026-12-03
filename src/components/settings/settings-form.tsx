"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

type FileRow = { id: string; fileName: string; uploaded: string };
type Result = { kind: "ok" | "error"; text: string };
type Status = Result | null;

function StatusLine({ status }: { status: Status }) {
  if (!status) return null;
  return (
    <p className={status.kind === "ok" ? "text-sm text-green-700 dark:text-green-400" : "text-sm text-red-600"}>
      {status.text}
    </p>
  );
}

async function send(url: string, method: string, body?: unknown): Promise<Result> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.ok) return { kind: "ok", text: "Saved." };
  const data = await res.json().catch(() => ({}));
  return { kind: "error", text: data.error ?? "Something went wrong." };
}

export default function SettingsForm({
  email,
  initialName,
  hasPassword,
  files: initialFiles,
}: {
  email: string;
  initialName: string;
  hasPassword: boolean;
  files: FileRow[];
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [nameStatus, setNameStatus] = useState<Status>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwStatus, setPwStatus] = useState<Status>(null);
  const [files, setFiles] = useState(initialFiles);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [deleteStatus, setDeleteStatus] = useState<Status>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setBusy("name");
    setNameStatus(await send("/api/account", "PATCH", { name }));
    setBusy(null);
    router.refresh();
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy("pw");
    const status = await send("/api/account", "PATCH", { currentPassword, newPassword });
    setPwStatus(status.kind === "ok" ? { kind: "ok", text: "Password updated." } : status);
    if (status.kind === "ok") {
      setCurrentPassword("");
      setNewPassword("");
    }
    setBusy(null);
  }

  async function deleteFile(id: string) {
    if (!confirm("Delete this uploaded file? This can't be undone.")) return;
    setBusy(`file:${id}`);
    const status = await send(`/api/files/${id}`, "DELETE");
    if (status.kind === "ok") setFiles((f) => f.filter((x) => x.id !== id));
    setBusy(null);
  }

  async function deleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setBusy("delete");
    const status = await send("/api/account", "DELETE", { confirmEmail });
    if (status.kind === "ok") {
      await signOut({ callbackUrl: "/" });
      return;
    }
    setDeleteStatus(status);
    setBusy(null);
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h2 className="font-medium text-neutral-900">Profile</h2>
        <form onSubmit={saveName} className="mt-4 space-y-4">
          <div>
            <Label>Email</Label>
            <Input value={email} disabled />
          </div>
          <div>
            <Label htmlFor="name">Name</Label>
            <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" size="sm" disabled={busy === "name"}>
              {busy === "name" ? "Saving…" : "Save"}
            </Button>
            <StatusLine status={nameStatus} />
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-medium text-neutral-900">{hasPassword ? "Change password" : "Set a password"}</h2>
        {!hasPassword && (
          <p className="mt-1 text-sm text-neutral-600">
            You signed up with Google. Set a password to also log in with your email.
          </p>
        )}
        <form onSubmit={savePassword} className="mt-4 space-y-4">
          {hasPassword && (
            <div>
              <Label htmlFor="current">Current password</Label>
              <Input id="current" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
          )}
          <div>
            <Label htmlFor="new">New password</Label>
            <Input id="new" type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" size="sm" disabled={busy === "pw"}>
              {busy === "pw" ? "Saving…" : "Update password"}
            </Button>
            <StatusLine status={pwStatus} />
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-medium text-neutral-900">Uploaded files</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Resumes you&apos;ve uploaded are stored privately and never published. Delete any you no
          longer need.
        </p>
        {files.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-500">No uploaded files.</p>
        ) : (
          <ul className="mt-4 divide-y divide-neutral-200 rounded-lg border border-neutral-200">
            {files.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-neutral-900">{f.fileName}</p>
                  <p className="text-xs text-neutral-500">
                    Uploaded {f.uploaded}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-600"
                  disabled={busy === `file:${f.id}`}
                  onClick={() => deleteFile(f.id)}
                >
                  {busy === `file:${f.id}` ? "Deleting…" : "Delete"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <section className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm dark:border-red-900">
        <h2 className="font-medium text-red-600">Delete account</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Permanently deletes your account, every portfolio (published ones go offline), their
          analytics, and all uploaded files. This can&apos;t be undone.
        </p>
        <form onSubmit={deleteAccount} className="mt-4 space-y-4">
          <div>
            <Label htmlFor="confirm-email">Type <strong>{email}</strong> to confirm</Label>
            <Input id="confirm-email" value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" variant="danger" size="sm" disabled={confirmEmail !== email || busy === "delete"}>
              {busy === "delete" ? "Deleting…" : "Delete my account"}
            </Button>
            <StatusLine status={deleteStatus} />
          </div>
        </form>
      </section>
    </div>
  );
}
