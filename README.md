# Portfolio OS

Turn a resume into a polished, publishable personal portfolio website — no code required.

Upload a resume (PDF/DOCX), paste LinkedIn text, or enter details manually → review and edit the
extracted profile → pick a theme → customize → preview at desktop/tablet/mobile widths → publish to
a public URL.

## Stack

- **Framework:** Next.js 16 (App Router) + TypeScript + Tailwind CSS v4
- **Auth:** NextAuth (email/password, plus optional Google OAuth; JWT sessions)
- **Database:** SQLite via Prisma (swap `DATABASE_URL` for Postgres in production)
- **AI:** OpenAI (optional — see the integration boundary below)
- **File parsing:** `pdf-parse` (PDF), `mammoth` (DOCX)
- **Email:** Resend (optional, for password reset)

## Getting started

```bash
npm install
cp .env.example .env   # set AUTH_SECRET; everything else is optional
npx prisma migrate dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | Prisma connection string |
| `AUTH_SECRET` | yes | Signs session tokens (`openssl rand -hex 32`) |
| `APP_HOST` | yes | Your app's host, e.g. `portfolioos.com` — used for public URLs, the sitemap, and to tell your domain apart from custom domains |
| `LLM_BASE_URL` / `LLM_MODEL` / `LLM_API_KEY` | no | Optional model for extraction and rewrites — any OpenAI-compatible server, e.g. a free self-hosted open-source model ([deploy/ollama](deploy/ollama/README.md)) |
| `OPENAI_API_KEY` | no | Shortcut: use OpenAI's gpt-4o-mini as the model |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | no | "Continue with GitHub" (callback `<app-url>/api/auth/callback/github`); remembers the GitHub username |
| `GITHUB_TOKEN` | no | Raises GitHub's public API limit for project import (60 → 5,000/hour) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | no | "Continue with Google" (redirect URI `<app-url>/api/auth/callback/google`) |
| `RESEND_API_KEY` / `EMAIL_FROM` | no | Password-reset emails |

Every optional integration degrades honestly when unset — nothing pretends to succeed:

- **No model configured:** the built-in parser still extracts name, contact details, jobs, education,
  projects, skills, certifications and more; "Improve" does a safe local tidy-up (spacing,
  capitalisation, filler words) instead of a full rewrite.
- **No Google credentials:** the Google button is hidden.
- **No Resend key:** in development, reset links are printed to the server console; in production
  the email can't be sent.

## Importing someone's details

Three sources, usable in any combination (each one merges into what's there — no duplicates):

- **Resume file** (PDF/DOCX), including LinkedIn's *More → Save to PDF*.
- **Paste** — select-all/copy on a LinkedIn profile or any resume; buttons and menus are ignored.
- **GitHub** — a username (or connected account) imports public repos as projects plus languages.

How extraction stays trustworthy:

1. **Built-in parser** (`src/lib/extract/heuristic.ts`) — no network, no key. Detects sections and
   reads job/date/company layouts from Word/Docs resumes, LinkedIn PDFs and LinkedIn page pastes.
   Recognises skills for software, data, marketing, sales, finance, design, core engineering,
   product and HR (`src/lib/extract/lexicon.ts`). It only copies text; it never rewrites.
2. **Optional model** — if `LLM_BASE_URL`/`OPENAI_API_KEY` is set, its answer is merged on top.
3. **Grounding check** (`src/lib/extract/grounding.ts`) — every result is checked against the
   source: numbers must appear in it, employers/schools/skills must appear in it, and prose must be
   mostly the person's own words. Anything else is dropped and listed to the user ("we left out…").
   Model rewrites in the editor go through the same check.
4. **Cache** — identical input is parsed once (`ParseCache` table); GitHub data is cached for an hour.

In the editor, **Update from…** imports a newer resume, LinkedIn or GitHub and adds only what's new —
existing text is never overwritten, and Undo reverts it.

## Deploying a portfolio

One **Deploy** button in the editor. The dialog shows a readiness checklist, asks only for the site
address and what contact details to show (phone is hidden unless switched on), verifies the account
email once, then runs the deploy in the background (`after()` in
`src/app/api/portfolios/[id]/deploy/route.ts` → `src/lib/deploy/run.ts`) with live progress.

- Visitors see a **snapshot** made at deploy time (`Portfolio.liveContent`), cleaned and
  privacy-filtered by `src/lib/deploy/snapshot.ts`. Editing doesn't change the live site until
  **Update site**; the dashboard flags "edits not live".
- Sites are served by this app at `/u/<address>` (or a custom domain) — no third-party host, no cost.

Abuse protection (all enforced server-side, again inside the background job):

- Signed-in owner only; the account email must be verified (Google/GitHub sign-in, or a 6-digit
  emailed code — hashed, 15-minute expiry, 5 attempts).
- **One live site per account.** Deploying another asks to replace the current one.
- Required checklist (name, headline, About, one job/project/school, not the sample profile).
- Content must be portfolio-shaped: lengths and list sizes capped, only http(s) links, link-spam
  heuristics. Sending arbitrary data to the API can't turn it into general free hosting.
- 10 deploys/day and 10 portfolios per account; reserved addresses blocked; addresses unique.

## Analytics

Self-hosted and free (`src/lib/analytics.ts`), similar to Vercel Web Analytics: visitors, page views,
**bounce rate** (visits that left within 10 s without clicking), median **time on page**, scroll
depth, **sections reached**, sources, countries (when the host sends a geo header, e.g. Cloudflare),
devices, browsers, operating systems, link clicks, "online now", and change vs the previous period
over 7/30/90 days. The live page reports engagement with a tiny beacon (`site-tracker.tsx`) — no
cookies, no third-party scripts.

Privacy and integrity: IP addresses are never stored (a daily-rotating hash identifies a visit);
bots, crawlers and the owner's own visits aren't counted; reloads within 30 minutes count once; a
visitor can only update their own visit. Set `CLIENT_IP_HEADER` to the header your proxy controls
(see `.env.example`) so visitors can't fake their address.

Signed-in users land on the dashboard: their profile, their live site (preview, open, analytics)
and their portfolios. Hosting everything for free: [deploy/HOSTING.md](deploy/HOSTING.md).

## Features

- **Light/dark mode** for the app (Light / Dark / System toggle, applied before paint) and,
  independently, for each portfolio. A light portfolio previews as light inside a dark editor.
- **Four themes** — Minimal, Developer, Modern Professional, Creative — with distinct layouts and
  typography, each in light and dark. Accent colors used as text are adjusted to meet WCAG AA
  contrast against the active background.
- **Editor** with live preview, autosave (skipped when nothing changed), undo/redo (⌘Z / ⇧⌘Z),
  section reorder/hide, fonts (Inter, Poppins, Fraunces, JetBrains Mono), accent color, custom
  sections, version history with restore, and a mobile Edit/Preview layout. Themes use container
  queries, so the tablet/mobile preview genuinely renders the narrow layout.
- **Deploying:** see above — checklist, privacy choices, background deploy, share to LinkedIn,
  custom slugs and custom domains.
- **SEO:** per-portfolio title/description/Open Graph/canonical, schema.org `Person` JSON-LD,
  `sitemap.xml` of published portfolios, `robots.txt`.
- **Account:** password reset, change name/password, list and delete uploaded resumes, delete
  account (removes portfolios, analytics, and files from disk).
- **Analytics:** views, unique visitors, sources, devices and link clicks — see above.

## Security & privacy

- Portfolio, file, version and analytics endpoints check ownership server-side.
- Uploads are limited to 8 MB, checked by file signature (not just the browser-reported MIME type),
  stored outside `public/` (`/uploads`, gitignored), and never served.
- User-entered links are sanitized on public pages: only `http(s)` and `mailto` are rendered; bare
  domains get `https://`; `javascript:` and other schemes are dropped.
- Password-reset tokens are random, stored only as SHA-256 hashes, single-use, and expire in 1 hour;
  the request endpoint responds identically whether or not an account exists.
- Rate limits: AI and import 20 / 10 min per user, uploads 10 / 10 min, signup 5 / hour per IP,
  password reset 5–10 / 15 min per IP. The limiter is in-memory — back it with Redis if you run
  more than one instance.

## Custom domains

Connect a domain in the editor's Publish tab. Once the domain's DNS points at this deployment,
`src/proxy.ts` matches the request's `Host` header against `Portfolio.customDomain` and serves that
portfolio. There is no ownership-verification flow (such as a TXT-record challenge) yet, so add one
before relying on this for domains you don't control.

## LinkedIn import

"From LinkedIn" in the wizard takes pasted profile text (or upload LinkedIn's own "Save to PDF"
export as a resume). LinkedIn's API doesn't give third-party apps access to a member's full profile,
so a "connect your LinkedIn" button would be fake.

## Project structure

- `src/app` — landing, auth (login, signup, forgot/reset password), dashboard, wizard
  (`/dashboard/new`), editor (`/portfolio/[id]/edit`), analytics, settings, theme demos
  (`/demo/[themeId]`), public portfolios (`/u/[slug]`, `/sites/[host]`), `sitemap.ts`, `robots.ts`,
  and API routes.
- `src/components/portfolio/portfolio-view.tsx` — the four theme renderers.
- `src/components/editor/` — editor shell (content/design/publish/history) and the AI assist modal.
- `src/lib/` — Prisma client, auth, themes, fonts, types and normalizers, AI service, resume
  parsing, analytics, rate limiting, email, URL sanitizing, color contrast.
- `src/proxy.ts` — custom-domain routing.
- `prisma/schema.prisma` — `User`, `Portfolio`, `PortfolioVersion`, `PortfolioPageView`,
  `UploadedFile`, `PasswordResetToken`.
