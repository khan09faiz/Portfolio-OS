"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Button, buttonClass } from "@/components/ui/button";
import { applyDesign, getDesign, reportDesign, reviewDesign, type ActionState } from "@/lib/community/actions";

function Message({ state }: { state: ActionState }) {
  if (!state) return null;
  return (
    <p role={state.error ? "alert" : "status"} className={clsx("mt-2 text-sm", state.error ? "text-red-600" : "text-green-700 dark:text-green-400")}>
      {state.error ?? state.ok}
    </p>
  );
}

/** Get → apply. Signed-out people are sent to sign up and brought back here. */
export function GetPanel({
  designId,
  slug,
  priceLabel,
  signedIn,
  isAuthor,
  owned,
  portfolios,
}: {
  designId: string;
  slug: string;
  priceLabel: string;
  signedIn: boolean;
  isAuthor: boolean;
  owned: boolean;
  portfolios: { id: string; title: string; live: boolean }[];
}) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(null);
  const [target, setTarget] = useState(portfolios[0]?.id ?? "");
  const canApply = isAuthor || owned;

  if (!signedIn) {
    return (
      <div>
        <Link href={`/signup?next=${encodeURIComponent(`/community/${slug}`)}`} className={buttonClass({ size: "lg", className: "w-full" })}>
          Sign up to use this design
        </Link>
        <p className="mt-2 text-center text-xs text-neutral-500">
          Already have an account? <Link href={`/login?next=${encodeURIComponent(`/community/${slug}`)}`} className="font-medium text-brand hover:underline">Log in</Link>
        </p>
      </div>
    );
  }

  if (!canApply) {
    return (
      <div>
        <Button size="lg" className="w-full" disabled={pending} onClick={() => start(async () => setState(await getDesign(designId)))}>
          {pending ? "Adding…" : priceLabel === "Free" ? "Get this design, free" : `Get for ${priceLabel}`}
        </Button>
        <Message state={state} />
      </div>
    );
  }

  return (
    <div>
      <p className="mb-2 text-sm text-neutral-700">
        {isAuthor ? "This is your design." : "It's in your designs."} Apply it to a portfolio:
      </p>
      {portfolios.length === 0 ? (
        <Link href="/dashboard/new" className={buttonClass({ className: "w-full" })}>Create a portfolio first</Link>
      ) : (
        <div className="flex gap-2">
          <label htmlFor="apply-to" className="sr-only">Portfolio</label>
          <select
            id="apply-to"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="h-10 min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-2 text-sm text-neutral-900"
          >
            {portfolios.map((p) => <option key={p.id} value={p.id}>{p.title}{p.live ? " (live)" : ""}</option>)}
          </select>
          <Button disabled={pending || !target} onClick={() => start(async () => setState(await applyDesign(designId, target)))}>
            {pending ? "Applying…" : "Apply"}
          </Button>
        </div>
      )}
      <p className="mt-2 text-xs text-neutral-500">Only the look changes. A live site updates when you click “Update site” in the editor.</p>
      <Message state={state} />
    </div>
  );
}

export function ReviewForm({ designId, existing }: { designId: string; existing: { rating: number; comment: string } | null }) {
  const [state, action, pending] = useActionState(reviewDesign, null);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  return (
    <form action={action} className="rounded-xl border border-neutral-200 p-4">
      <input type="hidden" name="designId" value={designId} />
      <input type="hidden" name="rating" value={rating} />
      <fieldset>
        <legend className="text-sm font-medium text-neutral-900">{existing ? "Update your rating" : "Rate this design"}</legend>
        <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n === 1 ? "" : "s"}`}
              onClick={() => setRating(n)}
              className={clsx("text-2xl leading-none transition-colors", n <= rating ? "text-amber-500" : "text-neutral-300 hover:text-amber-300")}
            >
              ★
            </button>
          ))}
        </div>
      </fieldset>
      <label htmlFor="review-comment" className="mt-3 block text-sm text-neutral-700">What did you think? (optional)</label>
      <textarea
        id="review-comment"
        name="comment"
        defaultValue={existing?.comment}
        maxLength={400}
        rows={3}
        className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900"
      />
      <Button type="submit" size="sm" className="mt-2" disabled={pending || !rating}>{pending ? "Saving…" : existing ? "Update review" : "Post review"}</Button>
      <Message state={state} />
    </form>
  );
}

export function ReportForm({ designId }: { designId: string }) {
  const [state, action, pending] = useActionState(reportDesign, null);
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-neutral-500 hover:text-neutral-900">Report this design</summary>
      <form action={action} className="mt-2 space-y-2">
        <input type="hidden" name="designId" value={designId} />
        <label htmlFor="report-reason" className="block text-neutral-700">What&apos;s wrong with it?</label>
        <input id="report-reason" name="reason" maxLength={200} placeholder="e.g. offensive name, copied from someone else" className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-neutral-900" />
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "Sending…" : "Send report"}</Button>
        <Message state={state} />
      </form>
    </details>
  );
}
