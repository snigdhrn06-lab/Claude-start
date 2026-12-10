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
3. Wait for the loading screen to finish. The Setu Experience opens on its title screen.
4. Choose **Presenter-controlled**, then **Begin experience** (or **Resume** if you rehearsed earlier). Press **→** or a clicker's Page Down to build each chapter one step at a time. Nothing moves on by itself: you control the pace.
5. To open straight on a chapter, add `#ch=4` to the address (chapter 04), or `#ch=4&s=2` for a step.

If the laptop is slow, open Settings (gear, bottom left) and switch the scale to 10,000 accounts.

---

## Four modes

| Mode | What it is |
|---|---|
| **The Setu Experience** (default) | An interactive, presenter-controlled walk through ten chapters, from the 26% gap to the payoff. Every chapter has a number and title, a short intro, one main visual, details you can select, and step-by-step builds. Labelled `ILLUSTRATIVE SIMULATION · PROPOSED SETU WORKFLOW`. |
| **Live console** | The running system for any month 1 to 42. Run month replays the 12 stages. Four roles: Bank analyst, State hub / SLBC, Agent work list, Sunita. A With Setu / Without Setu toggle everywhere. Account view, coded flags export with a diff. |
| **Sandbox** | Change threshold, agent capacity, bonus (₹0 to 200), SHG share, data tier, Stage 0 size, privacy k, and the optional "someone else transacts" module; reruns all 18 live months. Pilot power calculator and national impact (low, mid, high). |
| **Evidence** | Every fact with its source and status (◆ = to verify), the simulation assumptions, the five tests explained for a first-year student, what this demo is not, and a glossary. |

### The ten chapters

| | Chapter | What you can do |
|---|---|---|
| 00 | The Gap | 100 markers, one per about 59 lakh accounts: 74 in use (filled teal), 26 unused for two years (orange ring). Hover or select a marker for its category in one shared readout. 59.04 / 43.67 / 15.37 crore count up. Sunita's marker is ringed in gold. |
| 01 | Meet Sunita | Illustrative, rural UP. Play Sunita's journey, or step through it: pension credited, agent visit, fingerprint fails twice, money out of reach, months pass, heading to inactivity. Setu is not in this story. |
| 02 | The Blind System | Bank, NPCI, PFMS and the BC agent move into one picture with a gap in the middle. Select each to see what it sees, what it cannot see, and what it knows about Sunita. |
| 03 | The Setu Engine | Bank data → feature builder → risk + cause model → coded flag → Setu hub, with packets on the monthly run. Select a stage for what enters, what happens, what comes out and where it runs. Optional Tiers 2 and 3, then "Setu can start with Tier 1 alone". |
| 04 | Six Signals | Six cards, each with its own mini chart. Sunita's three light up and flow into the model; the output reads ACCOUNT RISK: ELEVATED, LIKELY CAUSE: ACCESS FAILURE, CONFIDENCE: DEMONSTRATION VALUE. Select a signal for why it matters. |
| 05 | Privacy by Design | Inside and outside the bank. Inspect the data flow: raw fields stay locked inside, a four-field coded flag is built and crosses. Select any field to see whether it crosses. Four principles. |
| 06 | The Right Fix | The six-cause table with a rail badge on every fix. Select a cause for signals, action, rail and what success looks like. Step 2 selects Sunita's cause. |
| 07 | Sunita with Setu | Flag, diagnose, act (the work list inside the agent's existing BC device or app), confirm (no-amount SMS), outcome (4 of 6 months), and what counts as meaningful use. |
| 08 | The Pilot | 8 blocks, 240 agent areas, assigned at random within each block (seed 159) to three groups you can select. Roadmap, the ₹1.37 crore budget, the stop rule. |
| 09 | The Payoff | 2.26 crore a year, the mid-case funnel to 18 lakh, a scenario switcher (7.3 to 37.9 lakh, ₹441 to ₹166), the stop rule, and the closing: SETU, "One cause. One right fix. One account at a time." |

The same Sunita, the same coded ID (SX-7F3A-91) and the same marker carry through: orange marker (00), her story (01), fingerprint signal (04), coded flag (05), access-failure fix (06), agent visit (07), and her marker turning teal at the close (09).

### Controls

- **Chapter navigator** on the right: compact dots (current = pulsing yellow, seen = teal tick) or an expanded panel (**N**, or "All chapters" in every chapter header) with progress and a jump to any chapter.
- **Control bar**: chapters, previous / next chapter, previous / next step, play / pause, step dots you can click, replay chapter, restart, presenter / guided switch, shortcuts, fullscreen, exit.
- **Presenter-controlled**: the bar and navigator fade after 2.5 s of stillness and come back when the mouse moves; a small chapter label and a thin gold progress line stay. Play steps through the current chapter and stops at its end.
- **Self-guided**: chrome stays visible; play carries on from chapter to chapter at a calm pace (6 to 8 s a step).
- **Resume**: the last chapter, step and seen chapters are saved in the browser (`localStorage`). The title screen then offers **Resume** and **Start from beginning**.
- **Links**: the address follows your position (`#ch=3&s=1`). `?mode=judge` still opens the experience, so older links keep working.

---

## Keyboard

### The Setu Experience

| Key | Action |
|---|---|
| Space | Play / pause |
| → or Page Down | Next step, then the next chapter |
| ← or Page Up | Previous step |
| Shift + → / ← | Next chapter / start of this chapter (again for the previous one) |
| 0 to 9 | Jump to chapter 00 to 09 |
| N | Chapter navigator |
| R | Replay this chapter |
| Home | Restart from 00 |
| P | Presenter-controlled / self-guided |
| F | Full screen |
| Esc | Close a panel, leave full screen, or go back to the title screen |
| ? or H | Show the shortcuts |

Shortcuts are ignored while typing in a field. Presentation clickers that send Page Down / Page Up work.

### Live console

| Key | Action |
|---|---|
| ← / → | Previous / next month |
| R | Run month (replays the 12 stages for the next month) |
| Esc | Close the account view |

---

## Seed and scale

- Seed: **159** by default. Every account, village, agent, visit and outcome follows from it. Change it in Settings or with `?seed=42` in the URL.
- Scale: **60,000** accounts by default, or **10,000** for slower machines. Settings, or `?scale=10000`.
- Mode on open: `?mode=console`, `?mode=sandbox` or `?mode=evidence`.

Same seed and scale give the same district and the same numbers on every machine. The experience's marker layouts and pilot assignment also use seed 159.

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
| Five states hold 53% of unused accounts (UP 30.7, MP 30.2, Maharashtra 25.4, Bihar 22.7, WB 17.8) and the bank shares (BoI 33, Union 32, SBI 25, P&S 9, IOB 8). **The unit is not stated in the deck**; Evidence lists them as "% of accounts unused". Confirm | Team deck v4 |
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
2. **Retraining does not improve cause accuracy here.** Visit outcomes are fed back each month (class-prior matched to limit selection bias), but on this synthetic data cause accuracy stays flat at about 81 to 82%. The console shows the flat line rather than an invented rise.
3. **React, SVG and Framer Motion for the experience.** The earlier Canvas film was replaced by DOM and SVG chapters so every element can be selected, read by a screen reader and kept sharp on a projector. No new dependency: Framer Motion was already in the project. Unused audio and chart packages (howler, d3-sankey, d3-scale, d3-shape) were removed.
4. **Inter Display.** There is no separately packaged Inter Display font offline; the app uses Inter Variable with its optical-size axis, which gives the display cut at large sizes.
5. **A fixed 1920 × 1080 stage.** Each chapter is laid out on a 16:9 canvas that scales to fit the window, letterboxed. Text on the stage is mostly 18 px or larger at 1080p; the console keeps its 16 px floor.
6. **Run month.** All 18 live months are computed once at load (that is the 10-second loading screen). Run month replays the 12 stages for the next month, paced by each stage's real compute time, and says so on screen.
7. **National impact, low and high.** The mid case (8% of each year's new dormancy, about 18 lakh accounts, ₹27 to 63 crore) is the team's calculation from the facts table. Low (4%) and high (12%) are illustrative, half and one and a half times the mid case, with cost scaled in proportion. Labelled as such.
8. **Cost per account in the Sandbox.** The pilot's fixed cost (₹72 L engineering + ₹15 L cloud + ₹25 L evaluation) is shared in proportion to this district's 40 of the pilot's 240 agent areas, plus the bonuses actually paid in the run. It is a simulated figure, not the deck's ₹166 to ₹441.
9. **Light states on the map.** Gold = a self-initiated transaction in the last 3 months, ember = quiet for 4 to 23 months, grey = inoperative (24 months). "In use" always means 3 of 6.
10. **Single-file worker.** The single file runs the simulation in a classic (non-module) Web Worker, because Chrome will not start module workers from `file://`. If workers are blocked, it falls back to the main thread (the loading screen then pauses while it builds).
11. **The presenter is in control.** No chapter moves on by itself in presenter mode: play builds the steps of the current chapter and stops at its end. Only self-guided mode carries on to the next chapter, at 6 to 8 s a step.
12. **Two account totals.** The title uses 59.7 crore (4 Nov 2026, the brief). The 26% uses 15.37 of 59.04 crore (Aug 2026, the deck), because that is the base the 26% was computed on. Both are shown with their dates.
13. **Sunita is the deck's illustrative Sunita.** The experience uses the deck's story (8 silent months, 3 fingerprint failures, 4 of 6 months after the fix) and labels her a composite. Chapter 01 shows two failures on one visit and mentions the third on a later visit, so the counts match chapter 07. The Live console's synthetic Sunita is a separate, simulated person.
14. **Pilot groups.** The latest brief names the groups comparison, Setu through BC agents and Setu through SHGs, which also matches the simulation; the deck v4 wording (Setu + bonus, Setu only) was replaced in `facts.ts`. The 240 agent areas (30 per block) come from the team's pilot plan; their assignment on screen is a seeded illustration.
15. **Payoff scenarios.** The main scenarios are 7.3, 18.0, 20.5 and 37.9 lakh a year (₹441, ₹239, ₹222, ₹166 each). The model's stress case (2.2 lakh at ₹1,237) is outside the 7.3 to 37.9 range quoted in the brief, so it is shown as a footnote rather than hidden. The national cost (₹27 to 63 crore) is shown as the team's range, not recomputed per scenario.
16. **Colour is never the only cue.** In use = filled marker, unused = ring; pilot groups are hollow square, filled square and circle; signals and steps carry words, not just colour.
17. **Reduced motion.** With the system setting on, counters jump to their value, packets and pulses stop, and transitions become fades.

---

## Project layout

```
src/
  data/facts.ts         the only source of real-world numbers
  config.ts             seed, scale, months, defaults
  sim/                  synthetic district, accounts, features, models, pipeline, pilot (runs in a Web Worker)
  experience/           The Setu Experience
    Experience.tsx      frame: stage, keyboard, fullscreen, play timer, link
    meta.ts state.ts    chapter list and steps; presentation state and resume (localStorage)
    Opening.tsx Navigator.tsx Controls.tsx Backdrop.tsx kit.tsx
    chapters/           Ch00Gap … Ch09Payoff, one file per chapter
  console/              Live console: analyst, hub, agent work list, Sunita, account view, export
  sandbox/ evidence/    the other two modes
  shell/                loading screen, left rail, settings, the permanent badge
tests/                  Vitest
scripts/screenshots.mjs Playwright QA: every chapter and step, keys, navigator, resume after refresh, links, other modes, console errors, external requests
scripts/app-shots.mjs   Playwright: console, sandbox and evidence screenshots
```

Screenshot scripts need Playwright with a Chromium build. If Playwright is installed globally rather than in this project, point Node at it:

```bash
NODE_PATH=$(npm root -g) node scripts/screenshots.mjs dist           # full QA, a screenshot per step in shots/
NODE_PATH=$(npm root -g) node scripts/screenshots.mjs dist --quick   # one screenshot per chapter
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
- [x] The Setu Experience: title screen with Begin / Resume; ten chapters with step builds and selectable details; navigator (current dot yellow and pulsing, scale 1 → 1.35, 1.6 s, glow ring); control bar; presenter and self-guided modes; resume after refresh; direct links; keyboard and clicker; fullscreen; reduced motion
- [x] Live console: month stepper, Run month over 12 stages, four roles, counterfactual toggle, account view, coded flags export with diff, Hindi toggle with a review TODO
- [x] Sandbox: all sliders, outputs, power calculator, national impact low / mid / high (mid = 8%)
- [x] Evidence: facts with ◆, assumptions, five tests explained, what this demo is not, glossary
- [ ] 60 fps on the venue laptop. The experience animates SVG and CSS only while things move; check on the real machine and projector
- [x] No em dashes or hype words in on-screen copy
- [ ] Team: verify the ◆ facts (including the unit of the state and bank shares), confirm `pilotMonths`, get the Hindi reviewed, rehearse on the venue projector
