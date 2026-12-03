import { getTheme } from "@/lib/themes";

export type SocialLinks = {
  github?: string;
  linkedin?: string;
  website?: string;
  twitter?: string;
};

export type Experience = {
  id: string;
  company: string;
  role: string;
  employmentType?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  description?: string;
  achievements?: string[];
};

export type Project = {
  id: string;
  title: string;
  description?: string;
  technologies?: string[];
  image?: string;
  githubUrl?: string;
  demoUrl?: string;
};

export type Education = {
  id: string;
  institution: string;
  degree: string;
  startDate?: string;
  endDate?: string;
  achievements?: string;
};

export type Publication = {
  id: string;
  title: string;
  authors?: string;
  venue?: string;
  date?: string;
  link?: string;
  summary?: string;
};

export type Achievement = {
  id: string;
  title: string;
  description?: string;
  date?: string;
};

export type SkillGroup = {
  id: string;
  category: string;
  skills: string[];
};

export type SectionId =
  | "hero"
  | "about"
  | "experience"
  | "projects"
  | "skills"
  | "education"
  | "research"
  | "achievements"
  | "contact";

export type ProfileContent = {
  fullName: string;
  headline?: string;
  summary?: string;
  photoUrl?: string;
  email?: string;
  phone?: string;
  location?: string;
  social?: SocialLinks;
  resumeUrl?: string;
  experience: Experience[];
  projects: Project[];
  skills: SkillGroup[];
  education: Education[];
  publications: Publication[];
  achievements: Achievement[];
};

export type DesignSettings = {
  themeId: string;
  mode: "light" | "dark";
  accentColor: string;
  backgroundColor?: string;
  fontFamily: string;
  sectionOrder: SectionId[];
  hiddenSections: SectionId[];
};

export const EMPTY_PROFILE: ProfileContent = {
  fullName: "",
  headline: "",
  summary: "",
  email: "",
  social: {},
  experience: [],
  projects: [],
  skills: [],
  education: [],
  publications: [],
  achievements: [],
};

export const DEFAULT_SECTION_ORDER: SectionId[] = [
  "hero",
  "about",
  "experience",
  "projects",
  "skills",
  "education",
  "research",
  "achievements",
  "contact",
];

export function defaultDesignSettings(themeId: string): DesignSettings {
  const theme = getTheme(themeId);
  return {
    themeId: theme.id,
    mode: theme.defaultMode,
    accentColor: theme.defaultAccent,
    fontFamily: theme.fontFamily,
    sectionOrder: DEFAULT_SECTION_ORDER,
    hiddenSections: [],
  };
}
