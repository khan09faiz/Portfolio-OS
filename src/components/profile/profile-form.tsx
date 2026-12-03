"use client";

import { useState } from "react";
import { Input, Label, ListInput, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import AiRewriteButton from "@/components/editor/ai-rewrite-button";
import { safeHref } from "@/lib/safe-url";
import type {
  Achievement,
  CustomSection,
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

const SOCIAL_FIELDS = [
  { key: "github", label: "GitHub", placeholder: "github.com/you" },
  { key: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/in/you" },
  { key: "website", label: "Website", placeholder: "yoursite.com" },
  { key: "twitter", label: "X / Twitter", placeholder: "x.com/you" },
] as const;

function DescriptionField({
  value,
  onChange,
  label = "Improve this description",
  placeholder = "Description",
}: {
  value?: string;
  onChange: (next: string) => void;
  label?: string;
  placeholder?: string;
}) {
  return (
    <div className="sm:col-span-2">
      <div className="mb-1.5 flex items-center justify-end">
        <AiRewriteButton text={value ?? ""} onApply={onChange} label={label} />
      </div>
      <Textarea rows={3} placeholder={placeholder} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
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
  const photo = safeHref(value.photoUrl);

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="font-medium text-neutral-900">Basics</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="pf-name">Full name</Label>
            <Input id="pf-name" value={value.fullName} onChange={(e) => set("fullName", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="pf-headline">Headline</Label>
            <Input id="pf-headline" value={value.headline ?? ""} placeholder="Software Engineer" onChange={(e) => set("headline", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="pf-email">Email</Label>
            <Input id="pf-email" type="email" value={value.email ?? ""} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="pf-phone">Phone</Label>
            <Input id="pf-phone" value={value.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="pf-location">Location</Label>
            <Input id="pf-location" value={value.location ?? ""} onChange={(e) => set("location", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="pf-photo">Profile photo URL</Label>
            <div className="flex items-center gap-2">
              {photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" className="h-10 w-10 shrink-0 rounded-full border border-neutral-200 object-cover" />
              )}
              <Input id="pf-photo" placeholder="https://…/me.jpg" value={value.photoUrl ?? ""} onChange={(e) => set("photoUrl", e.target.value)} />
            </div>
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="pf-summary" className="text-xs font-medium text-neutral-600">
              Summary
            </label>
            <AiRewriteButton text={value.summary ?? ""} onApply={(next) => set("summary", next)} label="Improve my introduction" />
          </div>
          <Textarea id="pf-summary" rows={4} value={value.summary ?? ""} onChange={(e) => set("summary", e.target.value)} />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SOCIAL_FIELDS.map((f) => (
            <div key={f.key}>
              <Label htmlFor={`pf-${f.key}`}>{f.label}</Label>
              <Input
                id={`pf-${f.key}`}
                placeholder={f.placeholder}
                value={value.social?.[f.key] ?? ""}
                onChange={(e) => set("social", { ...value.social, [f.key]: e.target.value })}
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
            <Input placeholder="Start date (e.g. Jan 2022)" value={item.startDate ?? ""} onChange={(e) => update({ startDate: e.target.value })} />
            <Input
              placeholder="End date"
              value={item.current ? "" : item.endDate ?? ""}
              disabled={item.current}
              onChange={(e) => update({ endDate: e.target.value })}
            />
            <Input placeholder="Type (Full-time, Internship…)" value={item.employmentType ?? ""} onChange={(e) => update({ employmentType: e.target.value })} />
            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                checked={Boolean(item.current)}
                onChange={(e) => update({ current: e.target.checked })}
                className="h-4 w-4 accent-neutral-900"
              />
              I currently work here
            </label>
            <DescriptionField value={item.description} onChange={(description) => update({ description })} />
            <div className="sm:col-span-2">
              <ListInput
                multiline
                separator={"\n"}
                placeholder="Key achievements — one per line"
                value={item.achievements ?? []}
                onChange={(achievements) => update({ achievements })}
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
            <ListInput placeholder="Technologies (comma separated)" value={item.technologies ?? []} onChange={(technologies) => update({ technologies })} />
            <Input placeholder="GitHub URL" value={item.githubUrl ?? ""} onChange={(e) => update({ githubUrl: e.target.value })} />
            <Input placeholder="Live demo URL" value={item.demoUrl ?? ""} onChange={(e) => update({ demoUrl: e.target.value })} />
            <Input className="sm:col-span-2" placeholder="Image URL (optional)" value={item.image ?? ""} onChange={(e) => update({ image: e.target.value })} />
            <DescriptionField value={item.description} onChange={(description) => update({ description })} />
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
            <ListInput placeholder="Skills (comma separated)" value={item.skills} onChange={(skills) => update({ skills })} />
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
            <Input className="sm:col-span-2" placeholder="Honours, GPA, relevant coursework (optional)" value={item.achievements ?? ""} onChange={(e) => update({ achievements: e.target.value })} />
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
            <Input placeholder="Authors" value={item.authors ?? ""} onChange={(e) => update({ authors: e.target.value })} />
            <Input placeholder="Conference or journal" value={item.venue ?? ""} onChange={(e) => update({ venue: e.target.value })} />
            <Input placeholder="Date" value={item.date ?? ""} onChange={(e) => update({ date: e.target.value })} />
            <Input className="sm:col-span-2" placeholder="DOI or paper link" value={item.link ?? ""} onChange={(e) => update({ link: e.target.value })} />
            <DescriptionField value={item.summary} onChange={(summary) => update({ summary })} label="Improve this summary" placeholder="Research summary (optional)" />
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
            <Input placeholder="Title (award, certification, hackathon…)" value={item.title} onChange={(e) => update({ title: e.target.value })} />
            <Input placeholder="Date" value={item.date ?? ""} onChange={(e) => update({ date: e.target.value })} />
            <Textarea className="sm:col-span-2" placeholder="Description" value={item.description ?? ""} onChange={(e) => update({ description: e.target.value })} />
          </div>
        )}
      />

      <ListSection<CustomSection>
        title="Custom sections"
        hint="Anything else worth showing — volunteering, talks, languages, interests."
        items={value.customSections ?? []}
        onChange={(items) => set("customSections", items)}
        newItem={() => ({ id: uid(), title: "", body: "" })}
        render={(item, update) => (
          <div className="grid grid-cols-1 gap-3">
            <Input placeholder="Section title (e.g. Volunteering)" value={item.title} onChange={(e) => update({ title: e.target.value })} />
            <DescriptionField value={item.body} onChange={(body) => update({ body })} label="Improve this section" placeholder="Content" />
          </div>
        )}
      />
    </div>
  );
}

function ListSection<T extends { id: string }>({
  title,
  hint,
  items,
  onChange,
  newItem,
  render,
}: {
  title: string;
  hint?: string;
  items: T[];
  onChange: (items: T[]) => void;
  newItem: () => T;
  render: (item: T, update: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(true);

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 text-left font-medium text-neutral-900"
        >
          <span className="text-xs text-neutral-400">{open ? "▾" : "▸"}</span>
          {title} <span className="text-neutral-400">({items.length})</span>
        </button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            onChange([...items, newItem()]);
            setOpen(true);
          }}
        >
          + Add
        </Button>
      </div>
      {hint && open && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
      {open && (
        <div className="mt-4 space-y-4">
          {items.map((item, i) => (
            <div key={item.id} className="rounded-xl border border-neutral-200 p-4">
              {render(item, (patch) => {
                const next = [...items];
                next[i] = { ...item, ...patch };
                onChange(next);
              })}
              <div className="mt-3 flex items-center justify-end gap-1">
                <Button type="button" size="sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                  ↑
                </Button>
                <Button type="button" size="sm" variant="ghost" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                  ↓
                </Button>
                <Button
                  type="button"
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
          {items.length === 0 && <p className="text-sm text-neutral-500">Nothing here yet.</p>}
        </div>
      )}
    </Card>
  );
}
