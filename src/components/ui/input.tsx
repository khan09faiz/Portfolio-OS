"use client";

import { InputHTMLAttributes, TextareaHTMLAttributes, forwardRef, useState } from "react";
import clsx from "clsx";

const field =
  "w-full rounded-lg border border-neutral-300 bg-white text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 disabled:opacity-60";

// Placeholder-only fields still get an accessible name.
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      aria-label={props["aria-label"] ?? (props.id ? undefined : props.placeholder)}
      className={clsx("h-10 px-3", field, className)}
      {...props}
    />
  )
);
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-label={props["aria-label"] ?? (props.id ? undefined : props.placeholder)}
      className={clsx("px-3 py-2", field, className)}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";

export function Label({ children, className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={clsx("mb-1.5 block text-xs font-medium text-neutral-600", className)} {...props}>
      {children}
    </label>
  );
}

/**
 * Edits a string[] as delimited text. Keeps the raw text locally so typing a
 * trailing separator ("Go, " or a new line) isn't immediately stripped, while
 * still reporting the parsed list on every change.
 */
export function ListInput({
  value,
  onChange,
  separator = ",",
  multiline = false,
  placeholder,
  rows = 3,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  separator?: "," | "\n";
  multiline?: boolean;
  placeholder?: string;
  rows?: number;
}) {
  const joiner = separator === "," ? ", " : "\n";
  const parse = (raw: string) => raw.split(separator).map((s) => s.trim()).filter(Boolean);
  const joined = value.join(joiner);
  const [raw, setRaw] = useState(joined);
  const [lastJoined, setLastJoined] = useState(joined);

  // Value replaced from outside (undo, AI, import): resync the text.
  if (joined !== lastJoined) {
    setLastJoined(joined);
    if (parse(raw).join(joiner) !== joined) setRaw(joined);
  }

  const handle = (next: string) => {
    setRaw(next);
    const parsed = parse(next);
    setLastJoined(parsed.join(joiner));
    onChange(parsed);
  };

  return multiline ? (
    <Textarea rows={rows} placeholder={placeholder} value={raw} onChange={(e) => handle(e.target.value)} />
  ) : (
    <Input placeholder={placeholder} value={raw} onChange={(e) => handle(e.target.value)} />
  );
}
