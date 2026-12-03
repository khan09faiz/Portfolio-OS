export const FONT_OPTIONS = [
  { name: "Inter", stack: "var(--font-inter), system-ui, sans-serif", sample: "Clean & neutral" },
  { name: "Poppins", stack: "var(--font-poppins), system-ui, sans-serif", sample: "Friendly & bold" },
  { name: "Fraunces", stack: "var(--font-fraunces), Georgia, serif", sample: "Editorial serif" },
  { name: "JetBrains Mono", stack: "var(--font-jetbrains), ui-monospace, monospace", sample: "Technical mono" },
] as const;

export function fontStack(name: string): string {
  return (FONT_OPTIONS.find((f) => f.name === name) ?? FONT_OPTIONS[0]).stack;
}
