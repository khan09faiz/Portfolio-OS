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
| `AUTH_TRUST_HOST` | self-hosting | Set to `true` when running `next start` outside Vercel, or every sign-in fails with Auth.js's `UntrustedHost` error |
| `OPENAI_API_KEY` | no | AI resume extraction and rewriting |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | no | "Continue with Google" (redirect URI `<app-url>/api/auth/callback/google`) |
| `RESEND_API_KEY` / `EMAIL_FROM` | no | Password-reset emails |

Every optional integration degrades honestly when unset — nothing pretends to succeed:

- **No OpenAI key:** resume parsing falls back to regex extraction (name, email, phone, links); the
  "Improve with AI" modal says AI isn't configured and leaves text unchanged.
- **No Google credentials:** the Google button is hidden.
- **No Resend key:** in development, reset links are printed to the server console; in production
  the email can't be sent.

## Features

- **Light/dark mode** for the app (Light / Dark / System toggle, applied before paint) and,
  independently, for each portfolio. A light portfolio previews as light inside a dark editor.
- **Four themes** — Minimal, Developer, Modern Professional, Creative — with distinct layouts and
  typography, each in light and dark. Accent colors used as text are adjusted to meet WCAG AA
  contrast against the active background.
- **Editor** with live preview, autosave of the draft (skipped when nothing changed), undo/redo (⌘Z / ⇧⌘Z),
  section reorder/hide, fonts (Inter, Poppins, Fraunces, JetBrains Mono), accent color, custom
  sections, version history with restore (publishes are labelled), and a mobile Edit/Preview layout. Themes use container
  queries, so the tablet/mobile preview genuinely renders the narrow layout.
- **Publishing:** drafts and live versions are separate — edits autosave privately, and visitors
  keep seeing the last published version until you click **Publish changes**. The editor flags
  unpublished changes (as does the dashboard), lets you preview the draft or the live site, and can
  discard changes back to the live version. Plus explicit confirmation, custom slugs (validated,
  unique, reserved words blocked), copy/share link, and custom domains verified by DNS TXT record.
- **SEO:** per-portfolio title/description/Open Graph/canonical, schema.org `Person` JSON-LD,
  `sitemap.xml` of published portfolios, `robots.txt`.
- **Account:** password reset, change name/password, list and delete uploaded resumes, delete
  account (removes portfolios, analytics, and files from disk).
- **Analytics:** views and unique visitors per day (14-day chart with a table view), top
  referrers, devices and — where the host provides it (Vercel, Cloudflare) — countries. The
  owner's own visits, bots, link-preview fetchers and prefetches aren't counted. Visitors are
  counted with a daily-rotating, per-portfolio hash; IP addresses and user agents are never stored.

## Security & privacy

- Portfolio, file, version, domain and analytics endpoints check ownership server-side.
- Custom domains are only served after a DNS TXT check proves the owner controls them.
- Uploads are limited to 8 MB, checked by file signature (not just the browser-reported MIME type),
  stored outside `public/` (`/uploads`, gitignored), and never served.
- User-entered links are sanitized on public pages: only `http(s)` and `mailto` are rendered; bare
  domains get `https://`; `javascript:` and other schemes are dropped.
- Password-reset tokens are random, stored only as SHA-256 hashes, single-use, and expire in 1 hour;
  the request endpoint responds identically whether or not an account exists.
- Rate limits: AI and import 20 / 10 min per user, uploads 10 / 10 min, signup 5 / hour per IP,
  password reset 5–10 / 15 min per IP, domain verification 10 / 10 min per user. The limiter is
  in-memory — back it with Redis if you run more than one instance.

## Custom domains

Connect a domain in the editor's Publish tab. Ownership is proven with DNS, as on most hosts:

1. Enter the domain. It's saved as *pending* with a random token, and nothing is served yet.
2. Point it at your deployment (CNAME to `APP_HOST`, or an A/ALIAS record for a root domain) and
   add the TXT record the editor shows: `_portfolio-os.<domain>` → `portfolio-os-verify=<token>`.
3. Click **Verify**. The server looks the record up and, if it matches, connects the domain.

`src/proxy.ts` rewrites requests for other hosts to `/sites/[host]`, which only serves domains that
have been verified. Pending claims aren't unique, so nobody can squat a domain: several accounts may
claim one, and whoever proves DNS control gets it (taking it over from a previous holder if
needed). A connected domain keeps serving while you verify a replacement. Verified domains become
the portfolio's canonical URL and are left out of the app's sitemap.

Domains connected before verification existed are moved back to pending by the migration and need
the TXT record once.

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
