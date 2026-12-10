# QA notes

## Automated
- `npm test`: formula, determinism (incl. run < 400 ms), 7 calibration targets + 50-seed robustness, exploit, 2,000-plan sweep, AI guards / disclosure gate / server handler.
- `npm run e2e` (needs `npm run build && npm run preview` running): full scripted playthrough at 1440×900. Asserts aha 1 (best-paid RM did the least; circles), aha 2 (Q2 strict rule: premium up 146.7 → 220.8, full cycle −6.8 → −21.4, displacement note), inspection memo labelled, post-mortem quotes are exact substrings, JSON/CSV downloads, sandbox, resume after reload, **zero console errors**.
- `npm run shots`: intro, briefing, plan, results, investigate at 1440×900, 1024×768, 390×844, and checks for horizontal overflow (none).

## Visual QA loop (fixed)
- Plan clause component was defined inside render, so sliders lost focus while dragging: hoisted.
- Weight sliders jumped because they showed normalised values: now hold raw points.
- Chart text scaled too large on wide screens: chart capped at 760 px.
- Demo mode skipped the floor, so chatter was empty: results now generate it too.
- Mobile ledger tables: tighter cells; wide tables scroll inside their own container.

## Open issues
- Not deployed from this container (no Vercel credentials). Live AI never exercised: no API key here. Guards and handler are unit-tested; scripted fallback is what was played.
- The health check with a pasted user key only validates the key's format; a wrong key shows "AI ON" and then every call falls back to Scripted.
- Lighthouse was not run (no Lighthouse in the container). Manual a11y: skip link, focus outlines, labelled sliders with aria-valuetext, radiogroups with arrow keys, tooltips on focus, patterns as well as colour, reduced-motion floor uses a week slider. Contrast of pending text #6f685d on paper is about 4.6:1.
- Mobile: the measured table needs a sideways scroll at 390 px; chart labels are small there.
- Floor and results can both request chatter at once (harmless; last write wins).
- Bundle is about 550 KB (180 KB gzipped) in one chunk.


---

# Redesign v2 QA

## Phase A (shell, tokens, landing hero, home hub, settings)

Screens: `node e2e/shots-v2.mjs` → `e2e/shots/v2/{dark,light}-{1440,1024,390}-*.png` (not committed; regenerate locally). The script fails on page errors, console errors or horizontal overflow.

Found and fixed:
- Landing CTAs were invisible under reduced motion: their fade-up had an 800 ms delay that reduced motion didn't zero. The delay is now zeroed too.
- Landing footnote sat on top of lit windows → the skyline is shorter, the hero gets bottom padding, the scene is masked, and the note has a text shadow.
- A tower clipped the moon into a crescent shape → towers under the moon are capped.
- Home hero had an empty dark band above the skyline, and the copy sat on windows → the skyline fills the card under a bg scrim.
- Rail wordmark was shrunk with `transform: scale` (blurry, wrong hit area) → rendered at 15 px.
- Rail background stopped at 100vh on long pages → painted on the shell grid. On mobile that left a lighter 96 px strip → removed under 860 px.
- "Chapter 1 · The desk" wrapped badly at 390 → the chapter number moved into the eyebrow.
- Briefing still said premium / CSAT / true value / scorecard → renamed.

Automated: tsc clean; vitest 66/66 (engine calibration + AI); `e2e/playthrough.mjs` passes against `/play/c/1` with no console errors.

Open (owned by later phases):
- The v1 screens inside `/play/c/1` keep their old layouts (Phase B).
- No first-time-user timing yet: the tutorial is Phase B.
- No Lighthouse run yet (Phase F); the shell JS is 102.6 KB gzip (budget 200).

## Phases B–F QA (2026-12-10)

- Unit tests: 91/91 pass (engine calibration, scenario/chapters, progression, share, verify, help, recap, OG escaping). AI tests 8/8.
- `tsc --noEmit` clean. Production build OK: main JS ~115 kB gzip, CSS ~15 kB gzip (shell budget 200 kB).
- First-time e2e (`e2e/first-time.mjs`): landing → tutorial finished in 8 clicks, 9.4 s, 0 console errors (target <10 clicks, <180 s).
- Chapter 1 legacy playthrough (`e2e/playthrough.mjs`): PASSED, incl. resume-after-reload, exports, no console errors.
- Screenshot sweep (`e2e/shots-v2.mjs`): 14 routes × 3 widths × dark/light, no horizontal overflow, no errors.
- Fixed after review: negative reveal bars grew from the wrong edge; tie text in IOU chip; chapter list indent; "Pro mode" link had a default button background.
- Open: Lighthouse not run in this container (no network-free run configured); AI, Supabase, PostHog, Sentry are only exercised in their keyless/fallback paths until the owner adds keys.
- Note: the engine's wall-clock perf budgets (<400 ms run, <100 ms quarter) failed once when tests ran alongside a build and preview server; they pass on a quiet run. The budgets were left unchanged.
