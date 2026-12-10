# The Fine Print

An incentive-design teaching simulation (PromptEd 2026). You are the regional head of a fictional bank's Bengaluru wealth desk. Write the bonus plan for six relationship managers over four quarters, predict what they will do, then compare what the scorecard measured with what the bank actually earned.

## Run locally
```bash
cd fine-print
npm install
npm run dev            # http://localhost:5173 (serves /api/ai too)
```
Optional AI voices: copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. Without it everything works with labelled scripted text.

URL options: `?seed=123` for a different (deterministic) year, `?demo=1` to start at a played status-quo Q1.

## Test
```bash
npm test               # engine, calibration, sweep, AI guards, handler (several minutes: the sweep runs 2,000 plans)
npm run build && npm run preview &   # then:
npm run e2e            # scripted playthrough, asserts the teaching moments and no console errors
npm run shots          # screenshots at 1440, 1024, 390 wide into e2e/shots/sizes
npm run run-plan -- statusQuo        # print a reference run
```

## Deploy (Vercel)
Import the repository, set **Root Directory = `fine-print`** (framework Vite, build `npm run build`, output `dist`; `vercel.json` sets these). Add env vars `ANTHROPIC_API_KEY` and optionally `AI_MODEL_FAST`, `AI_MODEL_MAIN`. Or from the CLI:
```bash
cd fine-print && npx vercel --prod
```
The browser only talks to `/api/ai`; the key never leaves the server.

See `DECISIONS.md` (design and calibration choices, reference results), `QA_NOTES.md`, `PROMPT_LOG.md`.
