/**
 * Help center content. Kept in one place so the help page, its search and the
 * app's quick search (Ctrl/⌘ K) all point at the same articles. Every answer
 * describes what the product actually does today.
 */
export type HelpTopic = { id: string; title: string; blurb: string };
export type HelpArticle = { id: string; topic: string; title: string; body: string[]; steps?: string[]; link?: { label: string; href: string } };

export const HELP_TOPICS: HelpTopic[] = [
  { id: "start", title: "Getting started", blurb: "Create an account and your first portfolio." },
  { id: "import", title: "Importing your details", blurb: "Resume, LinkedIn and GitHub." },
  { id: "edit", title: "Editing and design", blurb: "Change words, sections, theme and colours." },
  { id: "deploy", title: "Putting your site online", blurb: "Deploy, update, take offline, your own address." },
  { id: "community", title: "Community designs", blurb: "Share your look, or use someone else's." },
  { id: "analytics", title: "Analytics", blurb: "Visitors, bounce rate and what people click." },
  { id: "account", title: "Account and privacy", blurb: "Settings, passwords, data and deleting your account." },
];

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: "first-portfolio",
    topic: "start",
    title: "Make your first portfolio",
    body: ["Setup is a short walk-through. Each screen asks one thing, and a live preview shows your site as you go. Your progress is saved in this browser, so you can leave and come back."],
    steps: [
      "Pick what you do (marketing, software, sales, finance and more). We tailor examples and skill suggestions to it.",
      "Tick what you already have: a resume, a LinkedIn profile, a GitHub account, or none of these.",
      "We read what you give us, then you fill in only what's still missing.",
      "Choose a look and click Create my portfolio.",
    ],
    link: { label: "Start setup", href: "/dashboard/new" },
  },
  {
    id: "no-resume",
    topic: "start",
    title: "I don't have a resume, LinkedIn or GitHub",
    body: [
      "That's fine. Choose “None of these” and you'll type your details in instead. Every step has examples for your field, and anything optional (like work experience) can be skipped.",
      "Sentence starters contain [blanks] such as [your role]. Replace them with your own words; we won't put a site online while any blanks are left.",
    ],
  },
  {
    id: "templates",
    topic: "start",
    title: "Choosing a template",
    body: [
      "There are four looks: Minimal, Developer, Modern Professional and Creative. Each is a different layout and type system, not just a colour change.",
      "Preview any of them with sample content first. You can switch at any time from the editor's Design tab without losing anything.",
    ],
    link: { label: "Browse templates", href: "/templates" },
  },
  {
    id: "import-resume",
    topic: "import",
    title: "Import a resume (PDF or Word)",
    body: [
      "Upload a PDF or .docx file. We pull out your name, contact details, experience, education, skills and projects with our own parser. No paid AI service is needed.",
      "Nothing is invented. Numbers, companies and skills are only kept if they appear in your file, and anything we couldn't read confidently is listed so you can check it.",
    ],
  },
  {
    id: "import-linkedin",
    topic: "import",
    title: "Import from LinkedIn",
    body: [
      "Open your LinkedIn profile, select everything on the page, copy it, and paste it into the LinkedIn step. Or use LinkedIn's “More → Save to PDF” and upload that file instead.",
    ],
  },
  {
    id: "import-github",
    topic: "import",
    title: "Import projects from GitHub",
    body: [
      "Type your GitHub username (or paste your profile link). We bring in your public repositories as projects, with their languages and descriptions. Private repositories are never touched.",
    ],
  },
  {
    id: "update-from-resume",
    topic: "import",
    title: "Update from a newer resume",
    body: [
      "In the editor, use “Update from…” above your profile. New jobs, skills and projects are added; what you've already written stays as it is. You'll see a summary of what changed before anything is saved.",
    ],
  },
  {
    id: "editor",
    topic: "edit",
    title: "Find your way around the editor",
    body: ["The editor has four tabs on the left and a live preview on the right (on phones, switch between Edit and Preview at the top)."],
    steps: [
      "Content: your words, jobs, education, skills and projects.",
      "Design: theme, light or dark, font, accent colour, and which sections show and in what order.",
      "Publish: your public link, custom URL, custom domain, and taking the site offline.",
      "History: earlier saved versions you can go back to.",
    ],
  },
  {
    id: "undo",
    topic: "edit",
    title: "Undo a change",
    body: ["Use Undo and Redo at the top of the editor, or Ctrl/⌘ Z and Shift + Ctrl/⌘ Z. Changes save automatically a moment after you stop typing."],
  },
  {
    id: "ai-rewrite",
    topic: "edit",
    title: "Improve wording with the rewrite button",
    body: [
      "Next to longer text fields there's a rewrite button. It tidies grammar and tone, and can tailor wording for a role. It never adds facts: if a rewrite introduces a number, company or skill that wasn't in your text, it's rejected.",
      "You always see the result first and choose whether to accept it.",
    ],
  },
  {
    id: "skills",
    topic: "edit",
    title: "Add or remove skills",
    body: ["In the Content tab, type a skill and press Enter, or tap a suggestion. Click the × on a skill to remove it."],
  },
  {
    id: "deploy",
    topic: "deploy",
    title: "Put your site online (deploy)",
    body: [
      "Open your portfolio and click Deploy. A short checklist shows anything that still needs doing, then you confirm your contact email and what personal details to show. We do the rest in the background; it takes a few seconds.",
      "To keep the service free and fair, each account can have one live site, and you need to verify your email the first time you deploy.",
    ],
    steps: [
      "Required: your name, a headline, a short About section, at least one job, project or school, and no sample content or [blanks].",
      "Recommended: three or more skills, a photo and a link (LinkedIn, GitHub or website).",
    ],
  },
  {
    id: "update-site",
    topic: "deploy",
    title: "Update a site that's already live",
    body: [
      "Edits don't change your live site straight away, so you can work on it in peace. When you're happy, click “Update site” in the editor. The dashboard shows “edits not live” when there's something waiting.",
      "You can update up to 10 times a day.",
    ],
  },
  {
    id: "privacy-on-site",
    topic: "deploy",
    title: "What visitors can see",
    body: [
      "When you deploy, you choose what to show. Your phone number is hidden unless you tick it, your city is shown only if you've added one (untick it to hide it), and visitors see the contact email you confirm, which doesn't have to be your login email.",
      "Visitors only see your portfolio. There are no Portfolio OS links or ads on it.",
    ],
  },
  {
    id: "owner-bar",
    topic: "deploy",
    title: "Get back to your dashboard from your site",
    body: [
      "When you're logged in and open your own live site, a small bar appears at the bottom with Edit, Analytics and Dashboard. Only you see it; visitors never do. You can hide it for that visit with the × button.",
    ],
  },
  {
    id: "custom-url",
    topic: "deploy",
    title: "Change your link or use your own domain",
    body: [
      "In the editor's Publish tab you can change the end of your link (for example /u/maya-chen). Short, common words are reserved.",
      "To use a domain you own, add it there and point its DNS (a CNAME or A record) at where this app is hosted.",
    ],
  },
  {
    id: "take-offline",
    topic: "deploy",
    title: "Take your site offline",
    body: ["In the editor's Publish tab, click “Take offline”. Your portfolio stays saved, and you can deploy again whenever you like."],
  },
  {
    id: "use-community-design",
    topic: "community",
    title: "Use a community design",
    body: [
      "Open Community, preview any design with sample content, and click “Get this design”. Then choose which of your portfolios to apply it to. Only the look changes; your words, jobs and projects stay exactly as they are.",
      "If you change your mind, the editor's Undo or the Design tab puts it back. Everything in the community is free for now.",
    ],
    link: { label: "Browse community designs", href: "/community" },
  },
  {
    id: "share-design",
    topic: "community",
    title: "Share your own design",
    body: [
      "Style a portfolio in the editor's Design tab, then click “Share this design” (or go to Community → Share your design). Give it a name, a short description and a few tags.",
      "Only the design is shared: template, colours, font, light or dark, and which sections show in what order. It's always shown with sample content, so your details are never included. You need a verified email to share, and you can share up to 10 designs.",
    ],
    steps: [
      "Paid designs are coming. When they open, you'll be able to set a price on your designs; for now every design is free.",
      "You can rename, re-describe or delete your designs any time from My designs. People who already applied one keep the look.",
    ],
    link: { label: "Share a design", href: "/community/publish" },
  },
  {
    id: "report-design",
    topic: "community",
    title: "Report a design",
    body: ["On any design's page, use “Report this design” and say what's wrong. A design reported by 3 people is hidden straight away until a moderator reviews it. The moderator either brings it back or removes it, and the author sees the reason on their My designs page."],
  },
  {
    id: "analytics-basics",
    topic: "analytics",
    title: "Read your analytics",
    body: [
      "Open Analytics from the dashboard or from the bar on your live site. Pick 7, 30 or 90 days; every number is compared with the period before.",
    ],
    steps: [
      "Visitors: different people. Page views: every visit (a reload within 30 minutes counts once).",
      "Bounce rate: visits that left within 10 seconds without clicking anything. Lower is better.",
      "Time on page: the typical (median) visit length.",
      "Sources, countries, devices, browsers, link clicks, and how far down the page people got.",
    ],
  },
  {
    id: "analytics-privacy",
    topic: "analytics",
    title: "How visitors are counted (and kept private)",
    body: [
      "We never store visitors' IP addresses. A visitor is recognised by a code that changes every day, so nobody can be tracked over time. Bots and your own visits aren't counted.",
    ],
  },
  {
    id: "account-settings",
    topic: "account",
    title: "Change your name or password",
    body: ["Go to Account settings from the menu at the top right. If you signed up with Google or GitHub you can also set a password there."],
    link: { label: "Account settings", href: "/settings" },
  },
  {
    id: "verify-email",
    topic: "account",
    title: "Verify your email",
    body: [
      "We send a 6-digit code the first time you deploy. It lasts 15 minutes. If you signed in with Google or GitHub and your email is verified there, you're already verified.",
    ],
  },
  {
    id: "delete-account",
    topic: "account",
    title: "Delete your account",
    body: ["In Account settings, scroll to Delete account and type your email to confirm. Your portfolios, live site, uploads and analytics are removed."],
  },
];
