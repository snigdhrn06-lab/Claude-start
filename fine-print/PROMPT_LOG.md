# Prompt log

1. **Brief received**: one master prompt specifying the whole product, engine formulas, calibration targets, AI rules, stack, design and QA.
2. **Environment check**: found an existing repo with other apps, so built in `fine-print/`. No API key or Vercel CLI; scripted fallback is the default path.
3. **Engine first** (pure TS), then tests. Mistakes and fixes:
   - End-provision relabelling mutated shared ledger objects → rewrote it as a non-mutating copy.
   - With recognised accounting, the cost of the Q2 strict rule only appeared after the Q3 inspection → added origin-attributed conduct charges (full-cycle view). Totals unchanged.
   - No timing games appeared at all → raised `ratchetFactor` to 2.5 (logged).
   - Ananya sandbagged under a linear plan because of an audit asymmetry in the timing term → netted the audit share out of next-quarter payout.
   - Sweep found exploits at 1.56× and then 1.79× theory → audit idling factor, and ratchet fear only on ratcheted metrics. Now 1.35×.
   - My own extra calibration clause (gap ≥ 2× theory) failed at 74.86 vs 75.48. I replaced it with the sign-robust TH − SQ ≥ 2·|SQ| instead of tuning constants to pass a check I had invented.
4. **AI layer**: server handler with a fixed task whitelist, size cap, rate limit and key kept server-side; client with zod schema, number guard, disclosure guard, word caps, quote check, one retry, then labelled scripted fallback.
5. **UI**: auditor's-ledger design; screens built in flow order. The first E2E run passed; visual QA then found and fixed slider focus, jumping weights, chart scale, demo chatter and mobile tables (see QA_NOTES.md).
6. **Deploy prep**: found extensionless relative imports in the serverless function, which break under ESM on Vercel → added `.js` extensions.


---

## Redesign v2, Phase A

Prompt: "Claude Code redesign prompt v2: The Fine Print, rebuilt as a real product" (phases A–F). Phase A: audit (`REDESIGN_AUDIT.md`), plan (`REDESIGN_PLAN.md`), tokens, fonts, icon set, app shell (rail, top bar, bottom tabs, ⌘K palette), StepRail, PrimaryDock, settings, home hub and landing hero; v1 moved under `/play/c/1`. No AI prompt templates changed in this phase.

## Phases B–F

- New AI tasks: `help` (answers from the 14 help articles only, cites article ids, scripted search fallback) and `recap_feedback` (one-paragraph season note grounded in the player's own chapter results; deterministic fallback). Both go through `/api/ai` with zod schemas and are labelled AI vs Scripted in the UI.
- Water-cooler whispers, chapter targets and daily modifiers are deterministic engine output, not model text.
