"use client";

import { useState } from "react";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import AiRewriteButton from "@/components/editor/ai-rewrite-button";
import type {
  Achievement,
  Education,
  Experience,
  ProfileContent,
  Project,
  Publication,
  SkillGroup,
} from "@/lib/types";

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ProfileForm({
  value,
  onChange,
}: {
  value: ProfileContent;
  onChange: (next: ProfileContent) => void;
}) {
  const set = <K extends keyof ProfileContent>(key: K, v: ProfileContent[K]) =>
    onChange({ ...value, [key]: v });

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="font-medium text-neutral-900">Basics</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Full name</Label>
            <Input value={value.fullName} onChange={(e) => set("fullName", e.target.value)} />
          </div>
          <div>
            <Label>Headline</Label>
            <Input
              value={value.headline ?? ""}
              placeholder="Software Engineer"
              onChange={(e) => set("headline", e.target.value)}
            />
          </div>
          <div>
            <Label>Email</Label>
            <Input value={value.email ?? ""} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div>
            <Label>Phone</Label>
            <Input value={value.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
          </div>
          <div>
            <Label>Location</Label>
            <Input value={value.location ?? ""} onChange={(e) => set("location", e.target.value)} />
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-600">Summary</span>
            <AiRewriteButton
              text={value.summary ?? ""}
              onApply={(next) => set("summary", next)}
              label="Improve my introduction"
            />
          </div>
          <Textarea
            rows={3}
            value={value.summary ?? ""}
            onChange={(e) => set("summary", e.target.value)}
          />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(["github", "linkedin", "website", "twitter"] as const).map((key) => (
            <div key={key}>
              <Label className="capitalize">{key}</Label>
              <Input
                value={value.social?.[key] ?? ""}
                onChange={(e) =>
                  set("social", { ...value.social, [key]: e.target.value })
                }
              />
            </div>
          ))}
        </div>
      </Card>

      <ListSection<Experience>
        title="Experience"
        items={value.experience}
        onChange={(items) => set("experience", items)}
        newItem={() => ({ id: uid(), company: "", role: "", achievements: [] })}
        render={(item, update) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input placeholder="Company" value={item.company} onChange={(e) => update({ company: e.target.value })} />
            <Input placeholder="Role" value={item.role} onChange={(e) => update({ role: e.target.value })} />
            <Input placeholder="Start date" value={item.startDate ?? ""} onChange={(e) => update({ startDate: e.target.value })} />
            <Input placeholder="End date" value={item.endDate ?? ""} onChange={(e) => update({ endDate: e.target.value })} />
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-end">
                <AiRewriteButton
                  text={item.description ?? ""}
                  onApply={(next) => update({ description: next })}
                  label="Improve this description"
                />
              </div>
              <Textarea
                placeholder="Description"
                value={item.description ?? ""}
                onChange={(e) => update({ description: e.target.value })}
              />
            </div>
          </div>
        )}
      />

      <ListSection<Project>
        title="Projects"
        items={value.projects}
        onChange={(items) => set("projects", items)}
        newItem={() => ({ id: uid(), title: "" })}
        render={(item, update) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input placeholder="Title" value={item.title} onChange={(e) => update({ title: e.target.value })} />
            <Input
              placeholder="Technologies (comma separated)"
              value={(item.technologies ?? []).join(", ")}
              onChange={(e) => update({ technologies: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
            />
            <Input placeholder="GitHub URL" value={item.githubUrl ?? ""} onChange={(e) => update({ githubUrl: e.target.value })} />
            <Input placeholder="Demo URL" value={item.demoUrl ?? ""} onChange={(e) => update({ demoUrl: e.target.value })} />
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-end">
                <AiRewriteButton
                  text={item.description ?? ""}
                  onApply={(next) => update({ description: next })}
                  label="Improve this description"
                />
              </div>
              <Textarea
                placeholder="Description"
                value={item.description ?? ""}
                onChange={(e) => update({ description: e.target.value })}
              />
            </div>
          </div>
        )}
      />

      <ListSection<SkillGroup>
        title="Skills"
        items={value.skills}
        onChange={(items) => set("skills", items)}
        newItem={() => ({ id: uid(), category: "", skills: [] })}
        render={(item, update) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input placeholder="Category (e.g. Languages)" value={item.category} onChange={(e) => update({ category: e.target.value })} />
            <Input
              placeholder="Skills (comma separated)"
              value={item.skills.join(", ")}
              onChange={(e) => update({ skills: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
            />
          </div>
        )}
      />

      <ListSection<Education>
        title="Education"
        items={value.education}
        onChange={(items) => set("education", items)}
        newItem={() => ({ id: uid(), institution: "", degree: "" })}
        render={(item, update) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input placeholder="Institution" value={item.institution} onChange={(e) => update({ institution: e.target.value })} />
            <Input placeholder="Degree" value={item.degree} onChange={(e) => update({ degree: e.target.value })} />
            <Input placeholder="Start date" value={item.startDate ?? ""} onChange={(e) => update({ startDate: e.target.value })} />
            <Input placeholder="End date" value={item.endDate ?? ""} onChange={(e) => update({ endDate: e.target.value })} />
          </div>
        )}
      />

      <ListSection<Publication>
        title="Research & Publications"
        items={value.publications}
        onChange={(items) => set("publications", items)}
        newItem={() => ({ id: uid(), title: "" })}
        render={(item, update) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input placeholder="Title" value={item.title} onChange={(e) => update({ title: e.target.value })} />
            <Input placeholder="Venue" value={item.venue ?? ""} onChange={(e) => update({ venue: e.target.value })} />
            <Input placeholder="Authors" value={item.authors ?? ""} onChange={(e) => update({ authors: e.target.value })} />
            <Input placeholder="Link / DOI" value={item.link ?? ""} onChange={(e) => update({ link: e.target.value })} />
          </div>
        )}
      />

      <ListSection<Achievement>
        title="Achievements"
        items={value.achievements}
        onChange={(items) => set("achievements", items)}
        newItem={() => ({ id: uid(), title: "" })}
        render={(item, update) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input placeholder="Title" value={item.title} onChange={(e) => update({ title: e.target.value })} />
            <Input placeholder="Date" value={item.date ?? ""} onChange={(e) => update({ date: e.target.value })} />
            <Textarea className="sm:col-span-2" placeholder="Description" value={item.description ?? ""} onChange={(e) => update({ description: e.target.value })} />
          </div>
        )}
      />
    </div>
  );
}

function ListSection<T extends { id: string }>({
  title,
  items,
  onChange,
  newItem,
  render,
}: {
  title: string;
  items: T[];
  onChange: (items: T[]) => void;
  newItem: () => T;
  render: (item: T, update: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(true);

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="font-medium text-neutral-900"
        >
          {title} ({items.length})
        </button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onChange([...items, newItem()])}
        >
          + Add
        </Button>
      </div>
      {open && (
        <div className="mt-4 space-y-4">
          {items.map((item, i) => (
            <div key={item.id} className="rounded-xl border border-neutral-200 p-4">
              {render(item, (patch) => {
                const next = [...items];
                next[i] = { ...item, ...patch };
                onChange(next);
              })}
              <div className="mt-3 flex justify-end">
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-600"
                  onClick={() => onChange(items.filter((x) => x.id !== item.id))}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <p className="text-sm text-neutral-500">Nothing here yet.</p>
          )}
        </div>
      )}
    </Card>
  );
}
