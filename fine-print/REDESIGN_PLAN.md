# Redesign plan v2

Branch `redesign-v2`. Engine tests must stay green after every phase. Each phase ends with the visual QA loop, a commit and a push.

## Architecture
- **Routing:** React Router (data-free `BrowserRouter`), lazy routes for landing, game, Codex, help. SPA rewrites in `vercel.json`.
- **Styling:** CSS custom-property tokens (`src/styles/tokens.css`, primitives + semantic, dark/light) and **CSS modules** per component. No Tailwind.
- **Fonts:** Bricolage Grotesque (display), Onest (UI), Geist Mono (numbers), Instrument Serif italic (voices). All OFL via `@fontsource`; licences in `licenses/`. Clash Display/Satoshi swap in through `--font-display`/`--font-ui` (see DECISIONS).
- **Motion:** `motion/react` springs and tokens in `src/lib/motion.ts`; GSAP (SplitText, ScrollTrigger) on landing, title cards and reveal only; View Transitions for routes; Lenis on landing only; `canvas-confetti`; ZzFX sounds behind one `useSound` hook.
- **State:** `profile` store (XP, level, streak, freezes, tokens, achievements, codex, settings, quests) and `run` store (one per chapter/daily run: scenario, plans, predictions, interviews, step). Persisted locally (versioned, migrates v1). Supabase sync layer in Phase E.
- **Engine:** `packages/engine` (npm workspace) in Phase C, imported by client and server.

## Section → phase → files
| Brief section | Phase | Main files |
|---|---|---|
| 3 Brand, colour, grade, type | A | `src/styles/tokens.css`, `src/styles/base.css`, `src/components/Grain.tsx`, `src/components/Wordmark.tsx` |
| 3.6 Icons | A | `src/components/icons/*` |
| 3.6 Avatars | B | `src/components/avatar/*` |
| 4 Motion, juice, sound, reduced motion | A (tokens, hooks) · B/F (use) | `src/lib/motion.ts`, `src/lib/sound.ts`, `src/lib/haptics.ts` |
| 5 Routes, shell, step rail, primary button, ⌘K | A | `src/app/*`, `src/components/StepRail`, `PrimaryButton`, `CommandPalette` |
| 6.1 Landing | F | `src/routes/landing/*` |
| 6.2 Tutorial | B | `src/routes/game/tutorial/*` |
| 6.3 Home hub | A (shell) · C (content) | `src/routes/play/Home.tsx` |
| 6.4–6.8 Plan, Predict, Run, Reveal, Dig in | B | `src/routes/game/steps/*`, `src/components/office/*` |
| 6.9 Events, 6.10 Recap | B | `src/routes/game/events/*`, `src/routes/game/Recap.tsx` |
| 6.11 Codex, 6.12 Profile/leaderboard/settings | C (Codex, profile) · A (settings) · E (leaderboard) | `src/routes/codex`, `profile`, `settings`, `leaderboard` |
| 6.13 Help, palette search | F (articles) · A (palette shell) | `src/routes/help`, `src/content/help/*` |
| 7.1–7.3, 7.7 Campaign, stars, XP, achievements, tokens | C | `src/progress/*`, `packages/engine/src/scenarios.ts` |
| 7.4–7.6 Daily, streaks, sharing | D | `src/routes/daily`, `api/og.tsx`, `api/share.ts`, `src/routes/r` |
| 8 Plain language | A | `src/content/terms.ts` (single source of names + hover-card text) |
| 9 Supabase, verification, analytics, Sentry, PWA, SEO | E/F | `supabase/migrations/*`, `api/verify.ts`, `src/lib/analytics.ts`, `public/manifest.webmanifest`, `sw.js` |
| 10 Engine extensions | C | `packages/engine/src/{scenario,whisper,events}.ts` + tests |
| 12 QA | every phase | `e2e/*.mjs`, `QA_NOTES.md` |

## Things only the owner can provide (the game works without them)
Anthropic API key, Supabase project URL + anon key + service key, PostHog key, Sentry DSN, production domain. Everything degrades to guest/local mode with labelled fallbacks when these are missing.
