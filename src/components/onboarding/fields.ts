import { SKILLS_BY_CATEGORY } from "@/lib/extract/lexicon";

/**
 * Per-career guidance for the step-by-step setup. Everything here is a
 * *suggestion the person chooses* — examples and starters use [blanks] they
 * must fill, so nothing gets published that they didn't write or pick.
 */
export type Field = {
  id: string;
  label: string;
  hint: string;
  headlines: string[];
  starters: string[];
  skillCategories: string[];
  projectsLabel: string;
  projectsHint: string;
  theme: string;
};

const pick = (cats: string[], n = 14) => cats.flatMap((c) => (SKILLS_BY_CATEGORY[c] ?? []).slice(0, Math.ceil(n / cats.length)));

export const FIELDS: Field[] = [
  {
    id: "software",
    label: "Software & IT",
    hint: "Developer, engineer, QA, DevOps",
    headlines: ["Software Engineer", "Full-Stack Developer", "Backend Engineer", "DevOps Engineer"],
    starters: [
      "I'm a [your role] who builds [what you build] with [main technologies].",
      "Over [number] years I've worked on [kind of products], most recently at [company].",
    ],
    skillCategories: ["Programming Languages", "Frameworks & Libraries", "Cloud & DevOps"],
    projectsLabel: "Projects",
    projectsHint: "Apps, tools, open-source work — add a GitHub or demo link if you have one.",
    theme: "developer",
  },
  {
    id: "data",
    label: "Data & AI",
    hint: "Analyst, data scientist, ML engineer",
    headlines: ["Data Analyst", "Data Scientist", "Machine Learning Engineer", "Business Intelligence Analyst"],
    starters: [
      "I turn [kind of data] into decisions for [teams or businesses].",
      "I work mostly with [tools], and I'm proudest of [a result you achieved].",
    ],
    skillCategories: ["Data & AI", "Programming Languages"],
    projectsLabel: "Projects & analyses",
    projectsHint: "Dashboards, models, case studies — what question did it answer?",
    theme: "modern-professional",
  },
  {
    id: "marketing",
    label: "Marketing",
    hint: "Digital, brand, content, growth",
    headlines: ["Digital Marketing Manager", "Brand Manager", "Content Strategist", "Growth Marketer"],
    starters: [
      "I'm a [your role] who helps [kind of brands] reach [audience].",
      "I've run campaigns across [channels], and I care most about [what drives you].",
    ],
    skillCategories: ["Marketing"],
    projectsLabel: "Campaigns & work samples",
    projectsHint: "Campaigns, launches, content series — what was the goal and the result?",
    theme: "creative",
  },
  {
    id: "sales",
    label: "Sales & Customer Success",
    hint: "AE, BDR, account manager, CSM",
    headlines: ["Account Executive", "Business Development Manager", "Customer Success Manager", "Sales Manager"],
    starters: [
      "I help [kind of customers] solve [problem] with [product or service].",
      "I've worked in [industry] sales for [number] years, focused on [segment or region].",
    ],
    skillCategories: ["Sales & Customer Success"],
    projectsLabel: "Key wins & initiatives",
    projectsHint: "Deals, territories you grew, processes you built — only share what's public.",
    theme: "modern-professional",
  },
  {
    id: "finance",
    label: "Finance & Accounting",
    hint: "Analyst, accountant, auditor, banker",
    headlines: ["Financial Analyst", "Chartered Accountant", "Investment Banking Analyst", "FP&A Manager"],
    starters: [
      "I'm a [your role] specialising in [area of finance].",
      "I've supported [kind of companies or clients] with [what you do], using [tools].",
    ],
    skillCategories: ["Finance & Accounting", "Office & Productivity"],
    projectsLabel: "Projects & case studies",
    projectsHint: "Models, audits, process improvements — keep client details confidential.",
    theme: "modern-professional",
  },
  {
    id: "design",
    label: "Design & Creative",
    hint: "UI/UX, graphic, product, motion",
    headlines: ["Product Designer", "UI/UX Designer", "Graphic Designer", "Visual Designer"],
    starters: [
      "I design [what you design] for [who it's for].",
      "My work focuses on [your style or approach], and I mostly use [tools].",
    ],
    skillCategories: ["Design"],
    projectsLabel: "Portfolio pieces",
    projectsHint: "Add an image link for each piece — visuals matter most here.",
    theme: "creative",
  },
  {
    id: "engineering",
    label: "Engineering (core)",
    hint: "Mechanical, civil, electrical, electronics",
    headlines: ["Mechanical Engineer", "Civil Engineer", "Electrical Engineer", "Design Engineer"],
    starters: [
      "I'm a [discipline] engineer working on [kind of systems or projects].",
      "I've worked with [tools or standards] on [notable project].",
    ],
    skillCategories: ["Engineering & Hardware"],
    projectsLabel: "Projects",
    projectsHint: "Designs, builds, site projects — what was your part?",
    theme: "minimal",
  },
  {
    id: "product",
    label: "Product & Operations",
    hint: "PM, project manager, operations",
    headlines: ["Product Manager", "Project Manager", "Operations Manager", "Program Manager"],
    starters: [
      "I lead [kind of products or projects] from [start] to [finish].",
      "I work closely with [teams], and I'm proudest of [an outcome].",
    ],
    skillCategories: ["Product & Management"],
    projectsLabel: "Products & projects",
    projectsHint: "What you shipped or ran, and what changed because of it.",
    theme: "modern-professional",
  },
  {
    id: "hr",
    label: "HR & People",
    hint: "Recruiter, HRBP, L&D",
    headlines: ["HR Business Partner", "Talent Acquisition Specialist", "Recruiter", "People Operations Manager"],
    starters: [
      "I help [kind of companies] hire and grow [kind of teams].",
      "I focus on [area of HR], and I've built [programme or process].",
    ],
    skillCategories: ["HR & People"],
    projectsLabel: "Programmes & initiatives",
    projectsHint: "Hiring drives, onboarding programmes, culture initiatives.",
    theme: "minimal",
  },
  {
    id: "student",
    label: "Student / Fresher",
    hint: "Looking for my first role",
    headlines: ["Computer Science Student", "Commerce Graduate", "MBA Candidate", "Aspiring Data Analyst"],
    starters: [
      "I'm a [year/degree] student at [college], interested in [field].",
      "I'm looking for [internship or role] where I can [what you want to do].",
    ],
    skillCategories: ["Office & Productivity", "Programming Languages", "Marketing"],
    projectsLabel: "Projects & activities",
    projectsHint: "College projects, internships, clubs, competitions — they all count.",
    theme: "minimal",
  },
  {
    id: "other",
    label: "Something else",
    hint: "Any other field",
    headlines: ["Consultant", "Teacher", "Writer", "Entrepreneur"],
    starters: ["I'm a [your role] who [what you do best].", "I've spent [number] years in [field], focused on [specialty]."],
    skillCategories: ["Office & Productivity", "Product & Management"],
    projectsLabel: "Projects & work",
    projectsHint: "Anything you're proud of.",
    theme: "minimal",
  },
];

export const fieldById = (id: string | null | undefined) => FIELDS.find((f) => f.id === id) ?? FIELDS[FIELDS.length - 1];
export const suggestedSkills = (f: Field) => pick(f.skillCategories);
