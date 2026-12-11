"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { deleteDesign, updateDesign } from "@/lib/community/actions";

/** Edit a shared design's name, description and tags, or remove it. */
export default function ManageDesign({ design }: { design: { id: string; name: string; description: string; tags: string } }) {
  const [state, action, pending] = useActionState(updateDesign, null);
  const [open, setOpen] = useState(false);
  const [removing, start] = useTransition();

  return (
    <div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? "Close" : "Edit details"}</Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
          disabled={removing}
          onClick={() => {
            if (window.confirm(`Remove “${design.name}” from the community? People who already used it keep the look.`)) start(() => deleteDesign(design.id));
          }}
        >
          {removing ? "Removing…" : "Remove"}
        </Button>
      </div>
      {open && (
        <form action={action} className="mt-4 space-y-3">
          <input type="hidden" name="designId" value={design.id} />
          <div>
            <Label htmlFor={`name-${design.id}`}>Name</Label>
            <Input id={`name-${design.id}`} name="name" defaultValue={design.name} required minLength={3} maxLength={50} />
          </div>
          <div>
            <Label htmlFor={`desc-${design.id}`}>Description</Label>
            <Textarea id={`desc-${design.id}`} name="description" defaultValue={design.description} maxLength={280} rows={2} />
          </div>
          <div>
            <Label htmlFor={`tags-${design.id}`}>Tags</Label>
            <Input id={`tags-${design.id}`} name="tags" defaultValue={design.tags.split(",").join(", ")} maxLength={120} />
          </div>
          <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
          {state && <p role={state.error ? "alert" : "status"} className={state.error ? "text-sm text-red-600" : "text-sm text-green-700 dark:text-green-400"}>{state.error ?? state.ok}</p>}
        </form>
      )}
    </div>
  );
}
