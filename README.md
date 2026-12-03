# Portfolio OS

Turn a resume into a stunning, publishable personal portfolio website — no code required.

Upload a resume (PDF/DOCX) or enter details manually → review and edit the extracted profile →
pick a theme → customize → preview on desktop/tablet/mobile → publish to a public URL.

## Stack

- **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Auth:** NextAuth (credentials provider, plus optional Google OAuth; JWT sessions)
- **Database:** SQLite via Prisma (swap `DATABASE_URL` for Postgres in production)
- **AI:** OpenAI (optional — see fallback behavior below)
- **File parsing:** `pdf-parse` (PDF), `mammoth` (DOCX)

## Getting started

```bash
npm install
cp .env.example .env   # fill in AUTH_SECRET (already generated for local dev) and OPENAI_API_KEY
npx prisma migrate dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## AI integration boundary

`src/lib/ai.ts` is the single integration point for AI features (resume field extraction and
section rewriting). If `OPENAI_API_KEY` is not set, every AI function falls back to a
deterministic, local transformation instead of returning fake output — resume parsing falls back
to simple regex extraction (email, phone, GitHub/LinkedIn links) and content rewriting returns the
original text unchanged. The UI surfaces which path was used so users always know whether AI ran.

## Project structure

- `src/app` — routes: landing page, auth, dashboard, creation wizard (`/dashboard/new`), editor
  (`/portfolio/[id]/edit`), analytics (`/portfolio/[id]/analytics`), public portfolios
  (`/u/[slug]` and `/sites/[host]` for custom domains), and API routes.
- `src/components` — UI primitives, the profile form, theme picker, theme renderers
  (`src/components/portfolio/portfolio-view.tsx`), the editor shell, and the AI assist modal
  (`src/components/editor/ai-rewrite-button.tsx`).
- `src/lib` — Prisma client, auth config, theme registry, shared types, resume parsing, analytics,
  and the AI service layer.
- `src/middleware.ts` — routes requests whose `Host` header is a visitor's custom domain to
  `/sites/[host]`; everything else passes through untouched.
- `prisma/schema.prisma` — `User`, `Portfolio`, `PortfolioVersion`, `UploadedFile`,
  `PortfolioPageView`.

## Google sign-in

Set `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (OAuth client from
[Google Cloud Console](https://console.cloud.google.com/apis/credentials), redirect URI
`<your-app-url>/api/auth/callback/google`) to show "Continue with Google" on login/signup. Google
users are matched to app accounts by email; leaving these unset hides the button entirely —
nothing fakes success.

## AI assist in the editor

The Summary field and each Experience/Project description have an "Improve with AI" button
(`src/components/editor/ai-rewrite-button.tsx`) that shows the proposed rewrite before anything is
applied — nothing is overwritten silently. With no `OPENAI_API_KEY`, the modal says so and leaves
the text unchanged rather than pretending to improve it.

## Analytics

Every view of a published portfolio (via `/u/[slug]` or a connected custom domain) is recorded in
`PortfolioPageView`. The dashboard shows a view count per portfolio; `/portfolio/[id]/analytics`
shows total views and a 14-day daily breakdown.

## Custom domains

Enter a domain in the editor's "Domain" tab. This genuinely routes traffic — once the domain's DNS
points at wherever this app is deployed, `src/middleware.ts` matches the incoming `Host` header
against `Portfolio.customDomain` and serves that portfolio. There is no ownership-verification
flow (e.g. a TXT-record challenge) yet, so anyone who can point DNS at your deployment and claim an
unused domain string can serve a portfolio there — add verification before relying on this for
domains you don't control.

## Notes

- Resumes are stored outside `public/` (`/uploads`, gitignored) and are never served directly.
- Only a portfolio's owner can read, modify, or see analytics for it; public portfolio pages only
  serve portfolios with `status = "published"`.
- Themes (Minimal, Developer, Modern Professional, Creative) are distinct layouts and typographic
  systems, not recolors of one template — see `src/components/portfolio/portfolio-view.tsx`.
- "Import from LinkedIn" is a paste-your-profile-text (or upload LinkedIn's own "Save to PDF"
  export) flow, not OAuth scraping — LinkedIn's API does not grant third-party apps access to a
  member's full profile, so anything claiming to "connect your LinkedIn account" for this would be
  fake. It reuses the same AI extraction as resume upload (`/api/import/text`).
