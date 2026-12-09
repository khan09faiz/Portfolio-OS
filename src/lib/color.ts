function luminance(hex: string): number | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function mix(hex: string, target: number, t: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(c + (target - c) * t)
  );
  return "#" + ch.map((c) => c.toString(16).padStart(2, "0")).join("");
}

/**
 * An accent used as text must stay legible on the portfolio's background.
 * If it fails 4.5:1 (WCAG AA text), nudge it toward black (light mode) or white
 * (dark mode) just until it passes, so the hue survives instead of vanishing.
 */
export function readableAccent(accent: string, mode: "light" | "dark"): string {
  const bg = mode === "dark" ? luminance("#141414")! : 1;
  if (luminance(accent) === null) return accent;
  const target = mode === "dark" ? 255 : 0;
  for (let t = 0; t <= 1; t += 0.05) {
    const candidate = t === 0 ? accent : mix(accent, target, t);
    if (contrast(luminance(candidate)!, bg) >= 4.5) return candidate;
  }
  return mode === "dark" ? "#f0f0f0" : "#171717";
}

/** WCAG contrast ratio between two #rrggbb colors, or null if either is malformed. */
export function contrastRatio(a: string, b: string): number | null {
  const la = luminance(a);
  const lb = luminance(b);
  if (la === null || lb === null) return null;
  return contrast(la, lb);
}
