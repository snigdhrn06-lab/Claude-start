# Redesign audit (v1 → v2)

Screens from the v1 playthrough are in `docs/audit-v1/` (intro, briefing, plan, floor, results, investigate, inspection, post-mortem, report, sandbox, mobile results).

## What exists
- **Engine** (`src/engine/`, ~1,500 lines, pure TS): deterministic seeded quarter simulation, 8,008-allocation choice model, ledger with lagged items, conduct risk, inspection, resignations, reason codes, gaming flags, concepts. 58 tests (formulas, determinism, 7 calibration targets + 50 seeds, exploits, 2,000-plan sweep). **Sound. Keep untouched.**
- **AI layer** (`api/_handler.ts`, `src/ai/*`): task whitelist, 8 KB cap, rate limit, key server-side, zod schemas, number guard, disclosure gate in code, labelled scripted fallbacks. 8 tests. **Keep; extend with `help` and `recap_feedback`.**
- **State** (`src/state/store.ts`, `persistence.ts`): Zustand store of inputs, replay on load. **Keep the idea; restructure around chapters/runs/profile.**
- **UI** (`src/ui/*`, `App.tsx`): ten screens on a single page, paper-ledger look. **Rewrite.** Reusable logic: `derive.ts` (plan sentences, diffs, costs), `exports.ts`, `MeasuredVsTrue` maths, `Waterfall` data shaping, interview flow in `Investigate`.

## What works
- The two teaching moments land, and the E2E test proves them: the best-paid RM did the least for the bank (Q1), and closing the accounts loophole moved the gaming to mis-selling (Q2).
- Formula tooltips, honest AI labels, the offline fallback, save/resume.

## What's confusing or dull (matches the brief's diagnosis)
1. **Everything at once.** The plan desk shows ten clauses (six locked but visible), five sliders and a cost table on first contact.
2. **Jargon.** Premium, CSAT, persistency, conduct-risk stock, full-cycle value, recognised value.
3. **Two value figures** ("recognised" and "full-cycle") on the same screen. Players can't tell which one matters.
4. **The floor is bars.** Thirteen near-identical coloured columns; gaming isn't visible (ghosts are a hatch pattern).
5. **Results is a wall**: four headline figures, three tables, predictions, flags, annotated plan, four margin notes and a chart in one scroll.
6. **No pull to return**: no progression, no daily, nothing to collect or share.
7. **Next step unclear**: buttons move around; the important one is sometimes at the bottom of a long page.

## Broken or wrong (found in the audit)
- The quarter tracker highlights the *next* quarter while the floor of the current one plays (`QuarterTrack` uses the working quarter on `floor`).
- Floor chatter can contradict behaviour: Vikram opens ghost accounts but says "Good week with clients. Proper advice", because `INTRINSIC` is an open reason and the template ignores the allocation.
- Floor column heights barely vary, so the timing-game outline is the only signal and is easy to miss.
- On a 390 px screen the measured table needs a sideways scroll, and the rail (ledger + chatter) falls below the primary button.
- Health check with a pasted key only checks its format.

## Keep / rewrite / delete
| Path | Decision |
|---|---|
| `src/engine/**` + tests | **Keep**; move to `packages/engine` in Phase C; extend with `Scenario`, `whisper`, gamification events. |
| `api/_handler.ts`, `api/ai.ts`, `src/ai/*` | **Keep**; add tasks; fix chatter contradiction in fallbacks. |
| `src/state/persistence.ts` | **Rewrite** as a versioned local-first profile + runs store (migrates v1 saves). |
| `src/state/store.ts` | **Rewrite** (game store per run + profile store). |
| `src/ui/derive.ts`, `exports.ts` | **Keep**, rename copy. |
| `src/ui/components/*`, `src/ui/screens/*`, `App.tsx`, `app.css`, `tokens.css` | **Replace** in Phases A–B. During Phase A the v1 flow runs inside the new shell, re-skinned with v2 tokens and v2 words, so the app stays playable at every commit. |
| `e2e/*.mjs` | **Rewrite** for the new routes; keep the aha assertions. |
