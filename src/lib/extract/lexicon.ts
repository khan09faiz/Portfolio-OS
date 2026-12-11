/**
 * Skills dictionary across fields (software, data, marketing, sales, finance,
 * design, core engineering, product, HR). Used two ways:
 *  - detection: a skill is only ever reported if one of its spellings appears
 *    in the person's own text, so nothing is invented;
 *  - classification: items listed in a resume's skills section get a category.
 *
 * Each entry is "Canonical|alias|alias". `strict` entries are ambiguous as
 * plain words (Go, R, C, Word…) and are only matched, case-sensitively,
 * inside a skills section. See the prefixes on LEXICON below.
 */

type Group = { category: string; skills: string[]; strict?: string[] };

const GROUPS: Group[] = [
  {
    category: "Programming Languages",
    skills: [
      "JavaScript|JS", "TypeScript", "Python", "Java", "C++|CPP", "C#|CSharp", "Golang", "^Rust", "Kotlin",
      "~Swift", "~Ruby", "PHP", "Scala", "MATLAB", "SQL", "Dart", "Perl", "Bash|Shell Scripting", "PowerShell",
      "Solidity", "Elixir", "Haskell", "Objective-C", "VBA", "^Julia", "Lua", "COBOL", "Fortran", "~Assembly",
    ],
    strict: ["Go", "R", "C"],
  },
  {
    category: "Frameworks & Libraries",
    skills: [
      "React|React.js|ReactJS", "Next.js|NextJS", "Vue.js|Vue|VueJS", "Angular|AngularJS", "Svelte",
      "Node.js|NodeJS", "~Express|Express.js", "NestJS", "Django", "Flask", "FastAPI", "Spring Boot", "~Spring",
      "Ruby on Rails|Rails", "Laravel", ".NET|dotnet", "ASP.NET", "Flutter", "React Native", "jQuery",
      "Tailwind CSS|Tailwind|TailwindCSS", "Bootstrap", "Redux", "GraphQL", "HTML|HTML5", "CSS|CSS3", "Sass|SCSS",
      "Three.js", "Electron", "Prisma", "Hibernate", "~Unity", "Unreal Engine",
    ],
  },
  {
    category: "Cloud & DevOps",
    skills: [
      "AWS|Amazon Web Services", "Azure|Microsoft Azure", "Google Cloud|GCP|Google Cloud Platform", "Docker",
      "Kubernetes|K8s", "Terraform", "Jenkins", "GitHub Actions", "CI/CD", "Linux", "Git", "Ansible", "Nginx",
      "Vercel", "Heroku", "Firebase", "~Serverless", "~Microservices", "REST APIs|REST API|RESTful", "gRPC",
      "Prometheus", "Grafana", "Datadog", "Cloudflare", "Supabase",
    ],
  },
  {
    category: "Data & AI",
    skills: [
      "PostgreSQL|Postgres", "MySQL", "MongoDB", "Redis", "SQLite", "Elasticsearch", "Kafka|Apache Kafka",
      "~Spark|Apache Spark|PySpark", "Hadoop", "Airflow|Apache Airflow", "Snowflake", "BigQuery", "Databricks", "dbt",
      "Pandas", "NumPy", "scikit-learn|sklearn", "TensorFlow", "PyTorch", "Keras", "OpenCV", "NLP|Natural Language Processing",
      "Machine Learning", "Deep Learning", "Computer Vision", "LLMs|LLM|Large Language Models", "Generative AI|GenAI",
      "Data Analysis|Data Analytics", "Data Visualization", "~Statistics", "ETL", "Power BI|PowerBI", "Tableau",
      "Looker", "^Excel|MS Excel|Microsoft Excel|Advanced Excel", "Google Sheets", "SAS", "SPSS", "Jupyter",
      "Hugging Face|HuggingFace", "LangChain", "A/B Testing", "Data Modeling", "Data Engineering", "DynamoDB", "Cassandra",
    ],
  },
  {
    category: "Marketing",
    skills: [
      "SEO|Search Engine Optimization", "SEM|Search Engine Marketing", "Google Ads|AdWords", "Meta Ads|Facebook Ads",
      "Google Analytics|GA4", "Content Marketing", "Social Media Marketing|SMM", "Email Marketing", "Marketing Automation",
      "HubSpot", "Mailchimp", "Marketo", "~Copywriting", "Brand Strategy", "Brand Management", "Market Research",
      "Growth Marketing", "Performance Marketing", "PPC|Pay-per-click", "Influencer Marketing", "Public Relations",
      "Content Strategy", "Product Marketing", "Campaign Management", "Semrush|SEMrush", "Ahrefs", "Hootsuite", "Canva",
      "WordPress", "Shopify", "Conversion Rate Optimization|CRO", "Digital Marketing", "Affiliate Marketing",
      "Event Marketing", "Google Tag Manager", "Marketing Analytics", "Social Media Management", "Community Management",
    ],
  },
  {
    category: "Sales & Customer Success",
    skills: [
      "Salesforce", "CRM", "Lead Generation", "B2B Sales", "B2C Sales", "Account Management", "Business Development",
      "Cold Calling", "~Negotiation", "Pipeline Management", "Sales Forecasting", "Key Account Management",
      "Customer Success", "Inside Sales", "Enterprise Sales", "SaaS Sales", "Zoho CRM|Zoho", "Pipedrive",
      "Salesloft", "LinkedIn Sales Navigator|Sales Navigator", "~Prospecting", "~Upselling", "Channel Sales",
      "Retail Sales", "Customer Relationship Management", "~Gong", "Apollo.io", "Solution Selling", "Cold Emailing",
      "Client Relationship Management", "Territory Management", "Customer Support", "Zendesk", "Intercom",
    ],
  },
  {
    category: "Finance & Accounting",
    skills: [
      "Financial Modeling|Financial Modelling", "Financial Analysis", "~Valuation", "DCF|Discounted Cash Flow",
      "~Budgeting", "~Forecasting", "FP&A", "~Accounting", "~Bookkeeping", "~Auditing|Audit", "~Taxation", "GST", "IFRS",
      "US GAAP|GAAP", "Ind AS", "Tally|Tally ERP", "QuickBooks", "SAP FICO", "SAP", "Oracle Financials",
      "Bloomberg Terminal|Bloomberg", "Capital IQ", "Equity Research", "Investment Banking", "Mergers & Acquisitions|M&A",
      "Private Equity", "Risk Management", "Credit Analysis", "Portfolio Management", "Corporate Finance", "~Treasury",
      "Accounts Payable", "Accounts Receivable", "~Reconciliation|Bank Reconciliation", "Variance Analysis",
      "Cost Accounting", "Internal Controls", "SOX", "Due Diligence", "Xero", "NetSuite", "Financial Reporting",
      "Fund Accounting", "Wealth Management",
    ],
  },
  {
    category: "Design",
    skills: [
      "Figma", "Adobe Photoshop|Photoshop", "Adobe Illustrator|Illustrator", "InDesign", "Premiere Pro",
      "After Effects", "Adobe XD", "~Sketch", "UI Design", "UX Design", "UX Research", "~Wireframing", "~Prototyping",
      "User Research", "Design Systems", "Blender", "Lightroom", "Motion Graphics", "Graphic Design",
      "Interaction Design", "~Typography", "~Branding", "~Framer",
    ],
  },
  {
    category: "Engineering & Hardware",
    skills: [
      "AutoCAD", "SolidWorks", "CATIA", "ANSYS", "Simulink", "PLC", "SCADA", "LabVIEW", "Revit", "STAAD Pro|STAAD.Pro",
      "Embedded Systems", "Arduino", "Raspberry Pi", "VLSI", "Verilog", "VHDL", "PCB Design", "Six Sigma",
      "Lean Manufacturing", "FEA|Finite Element Analysis", "CFD", "Fusion 360", "~Creo", "Primavera", "Quality Control",
      "IoT|Internet of Things", "RTOS", "FPGA",
    ],
  },
  {
    category: "Product & Management",
    skills: [
      "Product Management", "Project Management", "~Agile", "Scrum", "Kanban", "Jira", "Confluence", "Asana",
      "Trello", "~Notion", "Stakeholder Management", "Roadmapping|Product Roadmap", "OKRs", "PMP", "PRINCE2",
      "Product Strategy", "Go-to-Market|GTM", "User Stories", "Microsoft Project|MS Project",
      "Operations Management", "Supply Chain Management|Supply Chain", "Vendor Management", "Program Management",
      "Change Management", "Process Improvement", "Business Analysis", "Requirements Gathering", "~Logistics",
      "Inventory Management", "~Procurement",
    ],
  },
  {
    category: "HR & People",
    skills: [
      "~Recruiting|Recruitment", "Talent Acquisition", "~Onboarding", "~Payroll", "Employee Relations", "Workday",
      "Performance Management", "HRIS", "Compensation & Benefits|Compensation and Benefits", "Employer Branding",
      "Learning & Development|L&D", "Succession Planning", "Labor Law|Labour Law",
    ],
  },
  {
    category: "Office & Productivity",
    skills: [
      "Microsoft Office|MS Office", "PowerPoint|MS PowerPoint", "Google Workspace|G Suite", "Microsoft Teams",
      "~Slack", "Airtable", "Zapier",
    ],
    strict: ["Word", "Outlook"],
  },
];

export type LexEntry = {
  name: string;
  category: string;
  /** Only counted when it appears in a skills section (it's also an everyday word). */
  sectionOnly: boolean;
  pattern: RegExp;
};

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

function build(spellings: string[], caseSensitive: boolean): RegExp {
  // Not preceded/followed by a letter, digit, or a symbol that is part of a
  // skill name (so "C" doesn't match inside "C++", "Java" not in "JavaScript").
  const body = spellings.map(escape).join("|");
  return new RegExp(`(?<![A-Za-z0-9+#])(?:${body})(?![A-Za-z0-9+#]|\\.[A-Za-z])`, caseSensitive ? "g" : "gi");
}

// Prefixes: "~" = skills-section only; "^" = case-sensitive ("Excel", not "excel at").
export const LEXICON: LexEntry[] = GROUPS.flatMap((g) => [
  ...g.skills.map((line) => {
    const sectionOnly = line.startsWith("~");
    const caseSensitive = line.startsWith("^");
    const spellings = line.replace(/^[~^]/, "").split("|");
    return { name: spellings[0], category: g.category, sectionOnly, pattern: build(spellings, caseSensitive) };
  }),
  ...(g.strict ?? []).map((name) => ({ name, category: g.category, sectionOnly: true, pattern: build([name], true) })),
]);

/** Skills from the dictionary that literally appear in `text`. */
export function findSkills(text: string, { inSkillsSection = false } = {}): LexEntry[] {
  const found: LexEntry[] = [];
  for (const entry of LEXICON) {
    if (entry.sectionOnly && !inSkillsSection) continue;
    entry.pattern.lastIndex = 0;
    if (entry.pattern.test(text)) found.push(entry);
  }
  // When both "Spring Boot" and "Spring" match, keep the more specific one.
  return found.filter(
    (e) => !found.some((o) => o !== e && o.name.length > e.name.length && o.name.toLowerCase().includes(e.name.toLowerCase()))
  );
}

/** The dictionary entry for a single skill as written ("ReactJS" → React), if any. */
export function lookupSkill(item: string): LexEntry | undefined {
  const t = item.trim();
  return LEXICON.find((e) => {
    e.pattern.lastIndex = 0;
    const m = e.pattern.exec(t);
    return m !== null && m[0].length === t.length;
  });
}

/** True if any spelling of `skill` occurs in `text`. */
export function skillAppearsIn(skill: string, text: string): boolean {
  const entry = lookupSkill(skill);
  if (entry) {
    entry.pattern.lastIndex = 0;
    if (entry.pattern.test(text)) return true;
  }
  return build([skill.trim()], false).test(text);
}

/** Skill names by category, for "suggested skills" chips (the person chooses; nothing is added for them). */
export const SKILLS_BY_CATEGORY: Record<string, string[]> = Object.fromEntries(
  GROUPS.map((g) => [g.category, g.skills.map((line) => line.replace(/^[~^]/, "").split("|")[0])])
);
