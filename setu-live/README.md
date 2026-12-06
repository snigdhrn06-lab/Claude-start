# Setu Live

A simulator, a digital twin, of **Setu**: software that runs inside banks, scores Jan Dhan accounts for the chance of going quiet, estimates the likely cause, matches a fix on rails that already exist (AePS iris, micro-ATM card + PIN, branch re-seeding, PMJDY overdraft, SHG network), routes it to an agent, an SHG sakhi or the branch, and measures meaningful use (3 of 6 months with a transaction she started herself).

Team 159 Souls, Christ University · Techfest 2026-27, IIT Bombay · India @ 71/100, Theme 3 finals.

Everything on screen is a **simulation on synthetic data** (the badge in the top right corner never goes away). Real-world numbers come only from `src/data/facts.ts` and are shown with their source. Setu is not a new app for citizens, and nothing here implies one.

---

## Run it offline

No internet is needed at any point after `npm ci`. Fonts are self-hosted, there are no CDNs, APIs or analytics.

```bash
npm ci
```

```bash
npm run build
```

This makes two builds:

| Build | Where | How to open |
|---|---|---|
| Static site | `dist/` | `npx serve dist`, then open the URL it prints |
| Single file | `dist-single/index.html` | double-click it (works from `file://`, from a USB stick) |

The single file carries the whole app, fonts included (about 1.2 MB). On first open the district is built in the browser, which takes about 10 seconds on a laptop; the loading screen shows progress.

Development server:

```bash
npm run dev
```

Tests (synthetic world, metrics on hand-checked examples, privacy gate, payout rules):

```bash
npm test
```

### Before the talk

1. Plug in to the projector, set the display to 1920 × 1080.
2. Open `dist-single/index.html` in Chrome or Edge, press **F** for full screen.
3. Wait for the loading screen to finish. Judge Mode opens on the title.
4. Press **Space** to play. Each chapter builds fast (12 to 18 s) and **stops on its yellow dot** with the whole board on screen. Explain it, then press **Space** to move straight on to the next chapter. Captions are on by default (**C** toggles). **H** turns the stops off; **B** jumps to the current chapter's finished board.

If the laptop is slow, open Settings (gear, bottom left) and switch the scale to 10,000 accounts.

---

## Four modes

| Mode | What it is |
|---|---|
| **Judge Mode** (default) | A scrubbable film that follows the finals deck slide by slide (chapters 00 to 10, about 2:38 of builds). Each chapter is a fast build that stops on its hold, the yellow dot, with every element of that slide on screen. Express cut exactly 2:00 (no stops), and five Q&A clips that each end on a board. Every frame is a pure function of time, so pausing, scrubbing and frame-stepping always show the same picture. |
| **Live console** | The running system for any month 1 to 42. Run month replays the 12 stages. Four roles: Bank analyst, State hub / SLBC, Agent work list, Sunita. A With Setu / Without Setu toggle everywhere. Account view, coded flags export with a diff. |
| **Sandbox** | Change threshold, agent capacity, bonus (₹0 to 200), SHG share, data tier, Stage 0 size, privacy k, and the optional "someone else transacts" module; reruns all 18 live months. Pilot power calculator and national impact (low, mid, high). |
| **Evidence** | Every fact with its source and status (◆ = to verify), the simulation assumptions, the five tests explained for a first-year student, what this demo is not, and a glossary. |

"Pause and explore" (**E**) in the film zooms into the Live console at the same month and the same entity (Sunita, her agent, the hub). "Back to film" returns to the exact frame.

---

## Keyboard

### Judge Mode

| Key | Action |
|---|---|
| Space or K | Play / pause. At a yellow dot: move on to the next chapter |
| H | Stop at yellow dots on / off (Full cut and Q&A clips) |
| B | Jump to this chapter's finished board |
| ← / → | Back / forward 5 s |
| Shift + ← / → | Previous / next chapter |
| J / L | Back / forward 10 s |
| 1 to 9, 0 | Jump to the start of chapter 00 to 08, 0 = chapter 10 |
| , / . | Step one frame back / forward (pauses) |
| C | Captions on / off |
| F | Full screen |
| E | Pause and explore in the Live console |
| ? | Show this list |
| Esc | Close menus |

### Live console

| Key | Action |
|---|---|
| ← / → | Previous / next month |
| R | Run month (replays the 12 stages for the next month) |
| Esc | Close the account view |

---

## Audio (optional)

The film works in silence. To add sound, drop files into `public/audio/` before building:

| File | Plays |
|---|---|
| `music.mp3` | Music bed, loops quietly under the whole film |
| `ch00.mp3` to `ch10.mp3` | Narration for each chapter, started at the chapter's beginning and kept in step when you scrub |

Missing files are skipped. Audio is not loaded when the single file is opened from `file://` (browsers block it there); use `npx serve dist` if you want sound.

---

## Seed and scale

- Seed: **159** by default. Every account, village, agent, visit and outcome follows from it. Change it in Settings or with `?seed=42` in the URL.
- Scale: **60,000** accounts by default, or **10,000** for slower machines. Settings, or `?scale=10000`.
- Mode on open: `?mode=console`, `?mode=sandbox` or `?mode=evidence`.

Same seed and scale give the same district, the same numbers and the same film on every machine.

### Hidden: record the film

Settings → Record film plays the current cut from the start and saves a 1080p `.webm` when it ends (Chrome or Edge). Use it to make a backup video in case the laptop fails on the day.

---

## Facts marked ◆ to verify before the finals

These come from the brief and must be checked against a primary source before 16 Dec 2026. Flip `status` to `'verified'` in `src/data/facts.ts` once done.

| Fact | Source given |
|---|---|
| OTP step-up for AePS withdrawals above ₹5,000 from 30 Jun 2026 | NPCI |
| Face authentication restricted for AePS cash withdrawals in 2026 | NPCI advisories via device vendors |
| Failed AePS debit auto-reversed by T+5, ₹100 a day if late | RBI 2019 TAT circular |
| 59.04 crore accounts (Aug 2026), 55.7% held by women, 99.92% villages within 5 km, FI-Index 64.2 | Team deck v4 |
| Inoperative share series: 39.6, 14.3, 20.2, 20.9, 23.3, 26.0% | Team deck v4 |
| Five states hold 53% of unused accounts (UP 30.7, MP 30.2, Maharashtra 25.4, Bihar 22.7, WB 17.8) and the bank shares (BoI 33, Union 32, SBI 25, P&S 9, IOB 8). **The unit is not stated in the deck**; the film labels them "% of accounts unused". Confirm | Team deck v4 |
| Findex 16% vs PMJDY 26%; 2.67 lakh camps; DPDP Rules 14 May 2027 | Team deck v4 |

Also open for the team:

- `src/config.ts`, `pilotMonths`: an older slide said a 6-month pilot, the plan says 18. The app uses 18. Confirm.
- `src/console/AgentPhone.tsx`: all Hindi strings are a team draft and need review by a native speaker, ideally someone who has worked as a BC.

---

## How the numbers are made

- **District.** An invented outline (not a real map), 120 villages, 4 blocks, 2 public sector bank and 2 RRB blocks, 40 agents (5 stop working at some point, 2 are set up to game the bonus), 30 SHGs. Modelled loosely on rural north Bihar.
- **Accounts.** 60,000 accounts over 42 months: 24 months of history and 18 months with Setu live. Each account has a hidden cause (healthy, fingerprint fails, no phone of her own, payments moved, scheme ended, agent gone, doesn't need it) that shapes its transactions. The mix and every other guess is in `src/sim/assumptions.ts` and listed in Evidence.
- **Calibration.** About 25% of accounts are inoperative at month 24 (the real figure is 26%; a test checks 24% to 28%).
- **Models.** A gradient-boosted tree model scores risk; a softmax model estimates the cause, trained on the Stage 0 sample (8% of quiet accounts with a recorded reason, 10% of them wrong). Five tests: ROC-AUC, F2 at threshold, calibration error, women/men recall ratio, cause accuracy. All model metrics are labelled "computed on synthetic data, shows how the five tests work, not a result".
- **Pipeline.** Extract, featurize, score, explain, privacy gate (k = 10 per village × cause, salted monthly coded ids), cross the boundary, route (agent capacity 25 a month, SHG, branch), visit, measure (3 of 6), pay (₹100 only after 3 of 6; 5% random back-checks; agents with many tiny same-day transactions are held), scorecard (Net Active Account Growth by bank, block, gender), retrain.
- **Counterfactual.** The same district with Setu switched off, so "with" and "without" differ only by Setu.
- **Pilot.** 40 agent areas randomised into 3 arms, analysed with a 500-resample cluster bootstrap. Labelled "simulated pilot, illustrating the design". The power calculator uses the team's pilot plan (240 areas, 3 arms, ~100 at-risk accounts each, p = 0.2, ICC 0.05 → MDE about 4.3 percentage points).

---

## Choices made where the brief was ambiguous

Where the brief left room, the more honest option was chosen. Each is listed here so the team can defend or change it.

1. **Risk label.** The brief says "inoperative within 12 months". With the 24-month definition of inoperative, an account that is active today cannot become inoperative within 12 months, so that label would be empty. The model instead predicts **no self-initiated transaction in the next 12 months**, among accounts not yet inoperative. Trained at month 12, tested at month 24 with outcomes from months 25 to 36.
2. **Retraining does not improve cause accuracy here.** Visit outcomes are fed back each month (class-prior matched to limit selection bias), but on this synthetic data cause accuracy stays flat at about 81 to 82%. The film and console show the flat line rather than an invented rise.
3. **Canvas 2D instead of PixiJS.** The film draws with Canvas 2D plus an additive particle layer and a bloom pass. It holds 60 fps at 1080p on a mid laptop and keeps the single-file build small. No PixiJS dependency.
4. **Inter Display.** There is no separately packaged Inter Display font offline; the app uses Inter Variable with its optical-size axis, which gives the display cut at large sizes.
5. **Text size on the film.** Nothing on the film is smaller than 20 px: `MIN_TEXT = 20` in `src/judge/kit.ts` is a floor applied to every label, source line and chip. The console keeps its 16 px floor.
6. **Run month.** All 18 live months are computed once at load (that is the 10-second loading screen). Run month replays the 12 stages for the next month, paced by each stage's real compute time, and says so on screen.
7. **National impact, low and high.** The mid case (8% of each year's new dormancy, about 18 lakh accounts, ₹27 to 63 crore) is the team's calculation from the facts table. Low (4%) and high (12%) are illustrative, half and one and a half times the mid case, with cost scaled in proportion. Labelled as such.
8. **Cost per account in the Sandbox.** The pilot's fixed cost (₹72 L engineering + ₹15 L cloud + ₹25 L evaluation) is shared in proportion to this district's 40 of the pilot's 240 agent areas, plus the bonuses actually paid in the run. It is a simulated figure, not the deck's ₹166 to ₹441.
9. **Light states on the map.** Gold = a self-initiated transaction in the last 3 months, ember = quiet for 4 to 23 months, grey = inoperative (24 months). "In use" always means 3 of 6.
10. **Single-file worker.** The single file runs the simulation in a classic (non-module) Web Worker, because Chrome will not start module workers from `file://`. If workers are blocked, it falls back to the main thread (the loading screen then pauses while it builds).
11. **Build, then hold.** Each chapter is a fast build that ends on a hold where every element of that deck slide is on screen; playback stops there in the Full cut so the presenter can explain, and Space moves on. The dots sit on the holds, not on chapter starts. The finished board keeps a little ambient motion while held (drifting light, travelling particles); that motion uses a separate clock and never changes a number.
12. **Two account totals.** The title uses 59.7 crore (4 Nov 2026, the brief). The 26% uses 15.37 of 59.04 crore (Aug 2026, the deck), because that is the base the 26% was computed on. Both are shown with their dates.
13. **Sunita's numbers come from the simulation.** The deck's Sunita has 3 fingerprint failures and 8 months without a withdrawal; the film shows what the synthetic Sunita actually did (labelled simulated), so a judge pausing on that frame sees numbers the console can reproduce.
14. **Pilot arms in the chart.** The deck's design is Setu + bonus, Setu only, comparison. The simulation was built with comparison, Setu via agents and Setu via SHGs, so the chart shows the simulated arms with their own names and a SIMULATED PILOT tag.
15. **Cinematic pass.** Per-chapter colour grade (soft-light shadow and highlight tints plus a drifting light leak), letterbox bars that open at the hold with a gold line counting down to it, whip transitions with chromatic split and glitch slices, impact flares and camera shake on scripted beats (`beats` in `src/judge/script.ts`). All of it is a function of time, so scrubbing stays exact.

---

## Project layout

```
src/
  data/facts.ts         the only source of real-world numbers
  config.ts             seed, scale, months, defaults
  sim/                  synthetic district, accounts, features, models, pipeline, pilot (runs in a Web Worker)
  judge/                the film: player, script (chapters, cues, beats, grades), scenes (deck1/2/3 + stage helpers), renderer and post effects (frame.ts)
  console/              Live console: analyst, hub, agent work list, Sunita, account view, export
  sandbox/ evidence/    the other two modes
  shell/                loading screen, left rail, settings, the permanent badge
tests/                  Vitest
scripts/screenshots.mjs Playwright: one frame per chapter, external-request check, fps sample
scripts/app-shots.mjs   Playwright: console, sandbox and evidence screenshots
```

Screenshot scripts need Playwright with a Chromium build. If Playwright is installed globally rather than in this project, point Node at it:

```bash
NODE_PATH=$(npm root -g) node scripts/screenshots.mjs dist          # one frame per hold
NODE_PATH=$(npm root -g) node scripts/screenshots.mjs dist 33.2 52   # or any times
```

---

## Acceptance checklist

- [x] `npm run build` makes `dist/` (works from `npx serve dist`) and `dist-single/index.html` (opens by double-click)
- [x] No network requests at runtime (checked by the screenshot script: "external requests: none")
- [x] Fonts self-hosted: Inter Variable, JetBrains Mono, Noto Sans Devanagari
- [x] Deterministic from seed 159 (test: same seed, same district and accounts)
- [x] Persistent `SIMULATION · SYNTHETIC DATA` badge on every screen
- [x] Every fix shows its rail badge; the agent view says "a work list inside the agent's existing BC device or app"
- [x] Real numbers only from `facts.ts`, with source; simulated numbers labelled; model metrics carry the "not a result" label
- [x] Judge Mode: follows the deck; fast builds that stop on each yellow dot with the full board; Express exactly 2:00; Q&A clips; current dot yellow and pulsing (scale 1 → 1.35, 1.6 s, glow ring); hover preview; drawer jumps to boards; keyboard; captions; speed 0.75 to 1.5; Pause and explore / Back to film; title stingers, whip transitions, colour grade, letterbox, grain and vignette; Record film (stops are skipped while recording)
- [x] Live console: month stepper, Run month over 12 stages, four roles, counterfactual toggle, account view, coded flags export with diff, Hindi toggle with a review TODO
- [x] Sandbox: all sliders, outputs, power calculator, national impact low / mid / high (mid = 8%)
- [x] Evidence: facts with ◆, assumptions, five tests explained, what this demo is not, glossary
- [ ] 60 fps on the venue laptop. The film now draws every frame, also while held. The screenshot script's fps sample runs in software GL and is not representative; check on the real machine and switch to 10,000 accounts in Settings if it stutters
- [x] No em dashes or hype words in on-screen copy
- [ ] Team: verify the ◆ facts (including the unit of the state and bank shares), confirm `pilotMonths`, get the Hindi reviewed, rehearse on the venue projector
