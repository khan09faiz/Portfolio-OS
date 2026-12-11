"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import ThemeThumbnail from "@/components/portfolio/theme-thumbnail";
import { publishDesign } from "@/lib/community/actions";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import type { DesignSettings } from "@/lib/types";

export default function PublishForm({
  portfolios,
  initialId,
  canPublish,
}: {
  portfolios: { id: string; title: string; design: DesignSettings; themeName: string }[];
  initialId?: string;
  canPublish: boolean;
}) {
  const [state, action, pending] = useActionState(publishDesign, null);
  const [id, setId] = useState(initialId && portfolios.some((p) => p.id === initialId) ? initialId : portfolios[0]?.id);
  const chosen = portfolios.find((p) => p.id === id) ?? portfolios[0];

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-5">
        <div>
          <Label htmlFor="portfolioId">Which portfolio&apos;s look?</Label>
          <select
            id="portfolioId"
            name="portfolioId"
            value={id}
            onChange={(e) => setId(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900"
          >
            {portfolios.map((p) => <option key={p.id} value={p.id}>{p.title} ({p.themeName})</option>)}
          </select>
          <p className="mt-1 text-xs text-neutral-500">To change the look, edit it in that portfolio&apos;s Design tab first.</p>
        </div>
        <div>
          <Label htmlFor="name">Design name</Label>
          <Input id="name" name="name" required minLength={3} maxLength={50} placeholder="e.g. Midnight Ink" />
        </div>
        <div>
          <Label htmlFor="description">Short description</Label>
          <Textarea id="description" name="description" maxLength={280} rows={3} placeholder="Who is it for, and what makes it stand out?" />
        </div>
        <div>
          <Label htmlFor="tags">Tags (up to 5, separated by commas)</Label>
          <Input id="tags" name="tags" maxLength={120} placeholder="dark, bold, marketing" />
        </div>
        <div>
          <Label htmlFor="price">Price</Label>
          <div className="mt-1 flex items-center gap-3">
            <Input id="price" value="Free" disabled className="w-32" />
            <span className="text-xs text-neutral-500">Paid designs are coming soon. You&apos;ll be able to set a price then.</span>
          </div>
        </div>
        <div className="rounded-xl bg-neutral-100 p-4 text-sm text-neutral-700">
          <p className="font-medium text-neutral-900">What gets shared</p>
          <p className="mt-1">Template, colours, font, light or dark, and section order. Never your name, jobs, contact details or photo: buyers see it with sample content.</p>
        </div>
        {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
        <Button type="submit" size="lg" disabled={pending || !canPublish}>{pending ? "Sharing…" : "Share in the community"}</Button>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-neutral-700">How buyers will see it</p>
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-sm">
          {chosen && <ThemeThumbnail key={chosen.id} profile={SAMPLE_PROFILE} design={chosen.design} className="aspect-[4/3]" />}
        </div>
      </div>
    </form>
  );
}
