# Portfolio OS

Turn a resume into a stunning, publishable personal portfolio website — no code required.

Upload a resume (PDF/DOCX) or enter details manually → review and edit the extracted profile →
pick a theme → customize → preview on desktop/tablet/mobile → publish to a public URL.

## Stack

- **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Auth:** NextAuth (credentials provider; JWT sessions)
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
  (`/portfolio/[id]/edit`), public portfolios (`/u/[slug]`), and API routes.
- `src/components` — UI primitives, the profile form, theme picker, theme renderers
  (`src/components/portfolio/portfolio-view.tsx`), and the editor shell.
- `src/lib` — Prisma client, auth config, theme registry, shared types, resume parsing, and the AI
  service layer.
- `prisma/schema.prisma` — `User`, `Portfolio`, `PortfolioVersion`, `UploadedFile`.

## Notes

- Resumes are stored outside `public/` (`/uploads`, gitignored) and are never served directly.
- Only a portfolio's owner can read or modify it; public portfolio pages only serve portfolios
  with `status = "published"`.
- Themes (Minimal, Developer, Modern Professional, Creative) are distinct layouts and typographic
  systems, not recolors of one template — see `src/components/portfolio/portfolio-view.tsx`.
