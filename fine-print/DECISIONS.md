# DECISIONS

## Environment findings (checked before building)

- Ubuntu 24.04 container, Node 22, npm 10, 4 cores. Chromium + Playwright 1.63 preinstalled at `/opt/pw-browsers`; installed the matching `playwright@1.63.0` as a dev dependency instead of `@playwright/test` (no browser download needed).
- The repository root (`Claude-start`) already holds unrelated apps (a Next.js app and `sapthagiri-app`). The Fine Print is a self-contained project in `fine-print/`. **On Vercel, set Root Directory = `fine-print`.**
- No Vercel CLI or Vercel credentials in the container, and no `ANTHROPIC_API_KEY`. So: not deployed from here, and the AI path was tested only through its guards, handler tests and the scripted fallback. The game is fully playable without a key.
- Toolchain: TypeScript 7 (`tsc --noEmit -p .`; `tsc -b` replaced in the build script), Vite 8, Vitest 5, React 18, Zustand 5, Framer Motion, d3-scale/d3-shape, zod 4, `@anthropic-ai/sdk`.

## Product decisions

- **True value shown two ways.** "Recognised" = value booked in a quarter (accounting view, includes later bills for earlier work). "Full-cycle" = everything a quarter's work will eventually be worth, with later lapses, remediation, clawbacks and the conduct-risk charges attributed back to the quarter that caused them. Full-cycle is the honest measure and is what the prediction "higher or lower" is scored on, what the chart plots and what the post-mortem uses. Totals are identical either way.
- **Conduct-risk attribution.** Each origin quarter o ≤ 3 carries `0.45·0.8^(3−o)` of its conduct-risk contribution as the expected inspection charge, and `0.25·0.8^(4−o)` as the year-end provision share. This makes the cost of mis-selling visible in the quarter it happens (aha 2 shows at Q2, not only after the inspection).
- **Chart.** Two aligned panels (scorecard average % vs full-cycle ₹L) instead of a single index chart: the baseline full-cycle value is negative (−2.1), so indexing to Q0 = 100 would be meaningless.
- **Aha 1 highlighting.** Under the status quo Ananya and Vikram tie at the top bonus (₹3.00L, capped). All tied top earners are circled in the measured ledger, the lowest-worth RM in the earned ledger.
- **Weights UI.** Sliders hold raw points; the score uses them rescaled to 100% (shown live). All-zero weights mean no variable pay.
- **Clause schedule.** Ten clauses: variable share, weights, curve, cap (Q1); account rule, complaint gate, plus persistency and team weights (Q2); clawback, audit, ratchet, tournament (Q3). The sandbox opens everything.
- **Interviews.** 3 per quarter across all RMs. Six topic chips always work (fallback-safe); free text is classified by AI when available, otherwise by a keyword classifier. The disclosure gate is code: open reasons always, guarded reasons only when asked about their topic, hidden reasons only with relevant evidence attached (audit or Board findings).
- **Resignations** take effect at quarter end; a rookie (k = 0.75, Joseph's preferences) replaces them. Hiring cost lands in the next quarter, or the year-end provision after Q4.
- **Demo mode** `?demo=1` loads a status-quo Q1 already played, on the results screen.
- **Persistence** stores only inputs (seed, plans, predictions, interviews, text); the engine state is replayed on load (deterministic). Corrupt saves are discarded with a notice.
- **Report** includes the theory-informed plan as a dashed comparison line, and status-quo / theory-informed totals for the same seed.

## Engine decisions (where the spec was ambiguous)

- Timing choice values next quarter's payout at face value (weight 1, not μ). With μ-weighting, a linear, uncapped, no-ratchet plan still made RMs shift sales, which contradicts the spec's own statement that such plans produce no timing games.
- Next quarter is assumed to repeat this quarter's allocation without carry-in; its payout is netted for the expected audit penalty share (fixes an asymmetry that made Ananya sandbag under linear pay).
- Pulled-forward premium adds to unsuitable premium exactly as specified (+0.15·pulled); deferral does not. Carry-in carries signed premium only.
- RMs choose on expected CSAT (noise mean 0); outcomes use the noise draw.
- Audit forfeits are real (reduce pay and bank cost). Empty weights ⇒ effective v = 0.
- The ratchet applies to premium and accounts targets only.
- Tournament threshold = second-highest score among the others (pass 1 from last allocations, pass 2 from pass-1 choices). Two passes only when team weight > 0 or tournament on.
- Initial conduct-risk stock M0 = one quarter of baseline unsuitable premium + ghost risk; baseline-era remediation and lapses land in Q1/Q2.
- Server-side "fallback models" parameter not used: a failed AI call falls back to labelled scripted text instead.

## Calibration log (every constant change)

Spec constants kept unchanged: conduct decay 0.8, ghost risk 0.3, inspection rate 0.45, threshold ₹40L, surcharge ₹5L, viral 10/3, provision rate 0.25, ghost provision 0.05.

| Constant | Spec | Now | Why |
|---|---|---|---|
| `ratchetFactor` | 0.5 | 2.5 | At 0.5 the ratchet priced only one quarter of a permanent target rise and no RM ever sandbagged (target 5 unreachable). 1.5 gave 1 timer on status quo + 50% ratchet, 2.0 exactly 2 (fragile), 2.5 gives 4. |
| `auditIdleFactor` | 0 (implicit) | 2 | Idling cost becomes −0.12·(1 + 2a)·max(0, COAST − 2): "reliable when watched". Without it, the random sweep found plans at 1.56× the theory-informed value. Theory-informed rises 32.7 → 37.7 (Vikram advises instead of coasting). Values 2/4/6 give the same result. |
| Ratchet fear term | max(0, S − 1) | w_P·max(0, P/T_P − 1) + w_A·max(0, A/T_A − 1) | Fear only on ratcheted metrics. The old form let team-only + ratchet plans make everyone service with zero bonus (sweep exploit at 1.79× theory). |

Explored and rejected: lowering inspection/provision rates (the status quo stays negative regardless; spec values kept).

Honest notes: a cliff alone never produces timing games here (baseline targets are easy, RMs clear 90% comfortably). Target 5 is met through the ratchet branch of its "or". The status-quo total is negative, so target 3 is tested both as TH ≥ 3·SQ and the sign-robust TH − SQ ≥ 2·|SQ| (74.9 ≥ 74.2).

## Reference results (seed 20261215)

| Plan | Q1 | Q2 | Q3 | Q4 | Year-end | **Total** |
|---|---|---|---|---|---|---|
| Status quo (recognised) | 5.1 | 5.8 | −25.5 | 4.3 | −26.8 | **−37.1** |
| Theory-informed (recognised) | 13.8 | 14.6 | 3.9 | 14.2 | −8.8 | **37.7** |
| Status quo, full cycle by quarter | −6.8 | −8.2 | −16.3 | −3.3 | | |
| Theory-informed, full cycle by quarter | 10.1 | 10.2 | 8.0 | 12.0 | | |

Other: status quo + strict account rule −81.7; zero variable pay 29.5 (Ananya, Farah, Meera resign after Q2); default plan −21.3. Random sweep of 2,000 plans: best 50.8 = 1.35× theory-informed (limit 1.5×).

---

# Redesign v2 decisions

## Phase A: foundations

- **Fonts.** The brief names Clash Display and Satoshi (Fontshare). Fontshare is blocked from the build environment and neither font is on npm, so the build uses open-licence substitutes with the same jobs: **Bricolage Grotesque** (display), **Onest** (UI), **Geist Mono** (numbers, tabular) and **Instrument Serif Italic** (voice). They all go through `--font-display` / `--font-ui` / `--font-mono` / `--font-voice`, so switching to Clash and Satoshi later means changing one file plus the imports in `main.tsx`. The OFL licences are in `licenses/`.
- **Styling.** Custom-property tokens (`src/styles/tokens.css`: hex first, then OKLCH where supported) plus CSS modules per component. No Tailwind, because the repo root's Tailwind PostCSS config broke local runs once already and Vite's PostCSS is now isolated.
- **Light-mode text colours.** Marigold, mint and coral fail AA as text on paper, so light mode adds `--money-ink`, `--real-ink` and `--leak-ink` (darker shades) for text and keeps the bright hues for fills.
- **Interim game.** Phase A doesn't rewrite the game screens. It moves v1 into `/play/c/1` as `LegacyGame`, scoped under `.legacy` and re-skinned through token aliases, with the new StepRail on top. Phase B replaces these screens one at a time, so the game stays playable at every commit.
- **Plain-language copy.** The UI reads its labels from `src/content/terms.ts`. The engine keeps its technical `METRIC_LABEL` for tests and exports; no UI screen uses it now.
- **Reduced motion.** Duration and delay are both zeroed (`animation-delay: 0`). Zeroing only the duration had left staggered landing elements invisible for up to 800 ms.
- **Routing.** React Router data router; `vercel.json` rewrites non-API paths to `index.html`. Routes from later phases render an honest "arrives in Phase X" page, never a fake one.

## Phases B–F

- **One loop, three uses.** The tutorial, chapters 2–4 and the Daily Desk share one component (`src/game/QuarterGame`) and one autosaved session store. Results are never saved: they are recomputed from the signed plan, because the engine is deterministic. Chapter 1 stays as the full four-quarter v1 flow (restyled). It is the deepest experience and already has inspection, the post-mortem coach, the report and the sandbox, and rewriting it would have put the calibrated teaching moments at risk.
- **Scenario config, not engine changes.** `packages/engine/src/scenario.ts` wraps the engine. It sets which quarter is played, the history before it, which clauses are open, which measures are allowed and any forced modifiers. The whole desk is always simulated, and `focus` is display-only. A test asserts that the default scenario produces byte-identical results to `simulateRun`. No formula, persona or constant changed.
- **Engine moved to `packages/engine`** with `.js` import specifiers, so the same files run in Vite, Vitest and Node serverless functions. `src/engine/index.ts` re-exports it.
- **Score per quarter = real profit of that quarter's work**: the sum of `trueValueOrigin`, which includes the costs that land later. This matches the full-cycle figures in the calibration table.
- **Stars are computed.**
  - One star: beat the plan you were handed.
  - Two stars: close 45% of the gap to the best known plan.
  - Three stars: close 80% of that gap.
  - The best known plan is the better of the theory-informed plan (restricted to the open clauses) and a per-chapter target found by a 350-plan random search. In Chapter 2 the restricted theory plan scores *worse* than the status quo. That is the displacement lesson, so the target is needed there.
  - Tests check that the thresholds are ordered and that each target earns three stars.
- **Chapter 1 stars**: 1 for finishing, 2 for breaking even, 3 for ₹25L or more (theory-informed gets 37.7).
- **Tutorial uses one split dial** (sales ↔ new accounts) on the real Q1 engine, focused on Ananya and Vikram. The first-time test does it in 8 clicks and about 8 seconds of automation.
- **Whisper network** runs the real engine on the draft plan and reports the top reason code as gossip, so it never lies. It costs one Insight token. Tokens are earned by stars only, capped at 10 and never sold.
- **Streak freezes** are earned (one per 7-day streak, max 2) and applied automatically. There are no reminders or notifications at all in this version, which goes beyond "off by default". Push reminders would need a backend scheduler, so they are cut rather than half-built.
- **Daily Desk**: the seed is an FNV hash of the IST date. The day's scenario picks one quarter modifier plus two of 28 others (32 in all). The first play is scored and recorded; replays are practice.
- **Sharing**: the share id is the plan itself (base64url JSON), so `/r/:id` re-runs the engine and marks the score Verified or not. The OG image is a static `og.png`. `api/og.ts` renders per-result SVG cards, but serving per-share OG meta to crawlers would need edge HTML rewriting, which is cut. The in-game "Save image card" makes a 1200×630 PNG on a canvas.
- **Backend is optional and lazy.**
  - The Supabase SDK is dynamically imported only when `VITE_SUPABASE_*` is set.
  - Every table has RLS, and the leaderboard is a view that exposes display names and scores only.
  - `api/verify` never trusts a client score: it re-simulates with `packages/engine`, allows only today's or yesterday's date (IST), allows one row per user per date and rate-limits by IP.
  - Guest → account sync merges by maximum and union, never overwriting.
- **Analytics and monitoring** are off without keys. Analytics are fixed event names with enum or number properties only, never free text, and respect Do Not Track. Sentry is lazy-loaded with tracing off.
- **AI tasks `help` and `recap_feedback`** use the same validated `callAI` path: schema, word caps and a number guard. Both have deterministic fallbacks labelled Scripted. The help assistant answers only from the help articles and glossary.
- **PWA**: a hand-written service worker (network-first for pages, cache-first for hashed assets, never `/api/`) instead of a plugin, to keep the build simple. The icons and OG image are rendered from SVG/HTML with the bundled Chromium (`scripts/make-icons.mjs`).
- **Landing**: an IntersectionObserver reveal for the story beats, Lenis smooth scrolling and GSAP SplitText for the headline. Lenis and GSAP load only on the landing page, only with full motion, and after first paint, so they don't hold back LCP.
- **Cuts** (honest list):
  - No drag-to-resize pie. The donut is a live view of per-measure sliders, which are accessible by keyboard.
  - No MorphSVG or Flip: the transitions use View Transitions and CSS.
  - No per-share OG HTML.
  - No push reminders.
  - No weekly leaderboard: daily only.
  - The office scene draws particles with CSS/SVG rather than canvas, which holds 60 fps for 6 desks.
