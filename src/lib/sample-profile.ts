import type { ProfileContent } from "@/lib/types";

/** Fictional person used only for theme previews and demos. */
export const SAMPLE_PROFILE: ProfileContent = {
  fullName: "Maya Chen",
  headline: "Product Engineer",
  summary:
    "I build thoughtful, fast web products — from database schema to the last pixel. Lately: collaborative editing and design systems.",
  email: "maya@example.com",
  location: "Toronto, Canada",
  social: { github: "github.com/example", linkedin: "linkedin.com/in/example" },
  experience: [
    {
      id: "x1",
      company: "Northwind Labs",
      role: "Senior Product Engineer",
      employmentType: "Full-time",
      startDate: "2022",
      current: true,
      description: "Lead engineer on the collaborative editor used by design teams.",
      achievements: ["Shipped real-time multiplayer editing", "Mentored four engineers"],
    },
    {
      id: "x2",
      company: "Brightpath",
      role: "Frontend Engineer",
      startDate: "2019",
      endDate: "2022",
      description: "Built the customer dashboard and its component library.",
    },
  ],
  projects: [
    {
      id: "p1",
      title: "Inkwell",
      description: "An offline-first notes app with end-to-end encrypted sync.",
      technologies: ["TypeScript", "React", "SQLite"],
      githubUrl: "github.com/example/inkwell",
    },
    {
      id: "p2",
      title: "Palette Lab",
      description: "Accessible color palette generator with contrast checks.",
      technologies: ["Svelte", "WebGL"],
      demoUrl: "example.com",
    },
  ],
  skills: [
    { id: "s1", category: "Languages", skills: ["TypeScript", "Go", "SQL"] },
    { id: "s2", category: "Tools", skills: ["React", "Postgres", "Figma"] },
  ],
  education: [
    { id: "e1", institution: "University of Waterloo", degree: "B.Sc. Computer Science", startDate: "2015", endDate: "2019" },
  ],
  publications: [],
  achievements: [{ id: "a1", title: "Speaker, Frontend Conf 2024" }],
  customSections: [],
};
