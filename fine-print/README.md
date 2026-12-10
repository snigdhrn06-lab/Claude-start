# The Fine Print

Write a bonus plan for six relationship managers at a fictional Bengaluru bank, then watch them game it. A free teaching game about incentive design: plan, predict, run, reveal, dig in.

## Run locally

```bash
cd fine-print
npm install
npm run dev          # http://localhost:5173
```

The game is complete without any keys. AI lines fall back to scripted text (labelled **Scripted**), accounts and global leaderboards stay off, and analytics and error reporting are off.

## What's where

| Route | What it is |
| --- | --- |
| `/` | Landing page with the scroll story |
| `/play` | Home hub: next step, Daily Desk, streak, Codex, chapters |
| `/play/tutorial` | Chapter 0, "First day": 2 RMs, 1 dial, under 3 minutes |
| `/play/c/1` | Chapter 1, "The desk": the full four-quarter year (inspection, post-mortem, report, sandbox) |
| `/play/c/2` … `/play/c/4` | One-quarter chapters, each built around one lesson, with computed star thresholds |
| `/play/recap` | Season recap for Chapter 1, as Wrapped-style slides |
| `/daily` | Daily Desk: one IST-dated scenario for everyone, with 3 of 32 modifiers |
| `/codex`, `/profile`, `/leaderboard` | Concept cards, progression, boards |
| `/help`, `/educators`, `/privacy`, `/terms`, `/settings` | Support pages |
| `/r/:id` | Shared result. The link carries the plan and the page re-runs the engine to verify the score |

Code map:
- `packages/engine/`: the deterministic simulation. It is shared by the browser, the tests and `api/verify`.
- `src/game/`: the quarter loop UI (plan builder, predict, office scene, reveal, dig in).
- `src/progress/`: XP, levels, achievements, Codex, streaks and gating.
- `src/lib/`: settings, sound, analytics, monitoring and the optional backend.
- `src/ui/`: the v1 screens used by Chapter 1.
- `api/`: serverless functions (`ai`, `verify`, `og`).
- `supabase/migrations/`: the database schema with row-level security.

## Test

```bash
npm test                     # engine calibration + scenario/chapter + AI + v2 unit tests
npm run build && npm run preview &
node e2e/first-time.mjs      # landing → tutorial done: < 10 clicks, < 3 min, no console errors
node e2e/playthrough.mjs     # Chapter 1 full year, asserts the teaching moments
node e2e/shots-v2.mjs        # every route × 3 sizes × dark/light, checks overflow and errors
```

## Environment variables

All of them are optional.

| Variable | Where | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | server | AI voices, interviews, feedback, help assistant |
| `AI_MODEL_FAST`, `AI_MODEL_MAIN` | server | Override the default models |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | client | Turns on accounts (magic link, Google) and global boards |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` | server | `api/verify` re-simulates and stores Daily scores |
| `VITE_POSTHOG_KEY`, `VITE_POSTHOG_HOST` | client | Anonymous product analytics (respects Do Not Track) |
| `VITE_SENTRY_DSN` | client | Error reporting (no PII, no replays) |

Never put a secret in a `VITE_` variable: those are shipped to the browser.

## Deploy (Vercel)

1. Import the repo and set the root directory to `fine-print`. The framework is Vite and the output is `dist`.
2. Add any of the environment variables above.
3. Optional backend:
   1. Create a Supabase project and run `supabase/migrations/0001_init.sql`.
   2. Enable the Email (magic link) and Google providers.
   3. Add your domain to the redirect URLs.

`vercel.json` rewrites app routes to `index.html`, serves `sw.js` uncached and caches hashed assets for a year.
