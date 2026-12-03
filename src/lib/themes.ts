export type ThemeDefinition = {
  id: string;
  name: string;
  description: string;
  palette: string[];
  fontFamily: string;
  defaultMode: "light" | "dark";
  defaultAccent: string;
};

export const THEMES: ThemeDefinition[] = [
  {
    id: "minimal",
    name: "Minimal",
    description: "Clean, elegant, typography-focused layout for any profession.",
    palette: ["#111111", "#ffffff", "#6366f1"],
    fontFamily: "Inter",
    defaultMode: "light",
    defaultAccent: "#111111",
  },
  {
    id: "developer",
    name: "Developer",
    description: "Technical, GitHub-inspired dark aesthetic for engineers.",
    palette: ["#0d1117", "#58a6ff", "#3fb950"],
    fontFamily: "JetBrains Mono",
    defaultMode: "dark",
    defaultAccent: "#58a6ff",
  },
  {
    id: "modern-professional",
    name: "Modern Professional",
    description: "Corporate, polished, recruiter-friendly design.",
    palette: ["#0f172a", "#2563eb", "#f8fafc"],
    fontFamily: "Inter",
    defaultMode: "light",
    defaultAccent: "#2563eb",
  },
  {
    id: "creative",
    name: "Creative",
    description: "Bold colors and visual storytelling for designers.",
    palette: ["#ff5e5b", "#ffed66", "#00b4a6"],
    fontFamily: "Poppins",
    defaultMode: "light",
    defaultAccent: "#ff5e5b",
  },
];

export function getTheme(id: string): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
