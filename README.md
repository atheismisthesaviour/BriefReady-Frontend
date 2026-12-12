# BriefReady

BriefReady helps freelancers turn a vague client message into a structured, editable brief without guessing. Every extracted item is labelled **Confirmed**, **Unclear**, **Missing**, or **Not requested**, backed by the client's exact words and a prioritised list of follow-up questions.

## The Problem

Client requests often arrive as short, ambiguous messages (e.g. *"Build a modern website quickly"*). When unstated expectations or vague words go unchallenged, scope misunderstandings surface after work has already started. BriefReady keeps facts grounded in verbatim client quotes and turns every gap into an explicit question.

## Setup

Requires **Node.js 24+** and **pnpm** (managed via Corepack for `pnpm@12.3.4`).

```bash
corepack pnpm install
corepack pnpm dev
```

Open:
- `http://localhost:3000/` — scroll-driven landing page
- `http://localhost:3000/app` — browser-only BriefReady workspace

## Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `corepack pnpm dev` | Start Next.js development server (Turbopack) |
| `build` | `corepack pnpm build` | Type-check and build production bundle |
| `start` | `corepack pnpm start` | Serve production build locally |
| `typecheck` | `corepack pnpm typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `test` | `corepack pnpm test` | Run Vitest unit & component test suites |
| `test:e2e` | `corepack pnpm test:e2e` | Run Playwright end-to-end tests |

## Architecture

- **Framework & Styling:** Next.js 16 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, Space Grotesk (`next/font/google`).
- **Landing Page (`/`):** [briefready-landing.tsx](components/landing/briefready-landing.tsx), [hero-sequence.tsx](components/landing/hero-sequence.tsx), and [reveal-words.tsx](components/landing/reveal-words.tsx) powered by GSAP (`ScrollTrigger`) and Lenis smooth scrolling over 190 WebP frames (`public/frames/desktop/` and `public/frames/mobile/`).
- **Pure Analysis Engine (`src/engine/`):** Zero React, DOM, storage, or network code.
  - [normalize.ts](src/engine/normalize.ts): lowercases, normalises curly apostrophes, and expands short forms (`ASAP`, `EOW`, `CMS`, etc.) while maintaining a character index map back to `original`.
  - [split-clauses.ts](src/engine/split-clauses.ts): splits sentences and clauses on `,`, `but`, `and`, `or` (preserving commas inside numbers like `$1,200`) and classifies clauses with priority `doubt` → `refusal` (masking negated requests like `"don't forget"`) → `request`.
  - [analyze.ts](src/engine/analyze.ts): detects project type, matches checklist topics on word boundaries, flags editable vague words (`VAGUE_WORDS`), marks unmentioned items `missing`, merges related gaps (`content` + `form_fields`, speed + `deadline`), sorts questions by priority, and builds `brief` from `confirmed` points only (`To be confirmed` otherwise; refusals under `Not included`).
  - [quote-check.ts](src/engine/quote-check.ts): verifies `original.slice(start, end) === quote` for every evidence entry and downgrades mismatches to `unclear`.
  - [reply.ts](src/engine/reply.ts): processes client answers under questions through the same doubt, refusal, and vague-word rules (`source: 'client_reply'`) without losing unrelated manual edits.
  - Typed data files in [src/engine/data/](src/engine/data): `checklist.ts`, `cues.ts`, `vague-words.ts`, `short-forms.ts`, `samples.ts`.
- **Workspace UI (`src/app/` & `app/app/page.tsx`):**
  - [BriefWorkspace.tsx](src/app/BriefWorkspace.tsx), [HighlightedMessage.tsx](src/app/HighlightedMessage.tsx), [PointsPanel.tsx](src/app/PointsPanel.tsx), [BriefPanel.tsx](src/app/BriefPanel.tsx), [ChecklistPanel.tsx](src/app/ChecklistPanel.tsx), [QuestionsPanel.tsx](src/app/QuestionsPanel.tsx), [VagueWordsPanel.tsx](src/app/VagueWordsPanel.tsx), and [ErrorBoundary.tsx](src/app/ErrorBoundary.tsx).
  - All client text is rendered strictly as React plain text (never HTML).
  - **Privacy:** Everything runs in memory in the browser; client messages are never sent over the network, logged, or saved to `localStorage`, cookies, analytics, or URL parameters.
- **Vercel Deployment ([vercel.json](vercel.json)):** Configured for Next.js App Router (`/` and `/app` are statically prerendered routes, so no SPA catch-all rewrite is needed), with `Referrer-Policy: no-referrer` on `/app` and immutable cache headers on `/frames/*`.

## Testing

- **Engine & Helper Unit Tests:** `src/engine/__tests__/` and `src/app/__tests__/helpers.test.ts` (determinism, Cases A/B/C, 10 sample requests, reply loop, quote verification, brief/checklist sync, plain-text export).
- **Component Tests:** `src/app/__tests__/workspace.test.tsx` (Vitest + Testing Library `jsdom` exercising every workspace button, re-analyse confirmation, and Clipboard API fallback).
- **End-to-End Tests:** `e2e/briefready.spec.ts` and `e2e/reviewer-audit.spec.ts` (Playwright at `390px` and `1440px`, 5× `/` ↔ `/app` navigation round trips with browser Back and refresh, and network log verification).

## AI Coding Tools Used

- **Antigravity** (Google DeepMind) was used for architecture planning, pure-TypeScript engine and UI implementation, test authoring, and browser verification.

## Known Limits

- **English rule-based matching only:** Non-English messages or implicit requirements without matching keywords default to `Missing` or `Unclear`.
- **Comma/conjunction list splitting:** Comma-separated sublists inside a clause (e.g. `"form with name, email and preferred class fields"`) split at `,` and `"and"`, so `form_fields` summary text may capture only the final clause rather than the whole list.
- **Predefined named-page list:** Custom page names outside the generic page-name dictionary (e.g. `"Classes page"`) are still counted via explicit page counts (`"4 page"`) but omitted from the named-page summary list.
- **Relative short-form deadlines:** `"by EOW"` expands to `"by end of week"` and is marked `confirmed` even when a specific calendar Friday is not yet pinned down.
- **No ESLint configuration:** `eslint` is not currently installed or configured in `package.json`.
- **Ephemeral session state:** All workspace data lives in React memory by design; refreshing `/app` clears the current brief.
