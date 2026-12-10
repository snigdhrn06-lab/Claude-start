// Scenario config: which quarter is played, what happened before it, which clauses are open,
// and any modifiers that override the player's plan. The default scenario reproduces the
// original full-year game exactly (see __tests__/scenario.test.ts). Nothing here changes a formula.
import type { GameState, Metric, Plan, Quarter, QuarterResult, ReasonCode } from './types.js';
import { DEFAULT_PLAN, METRICS, sanitisePlan } from './plan.js';
import { REFERENCE_PLANS } from './reference.js';
import { DEFAULT_SEED, mulberry32 } from './rng.js';
import { createInitialState, simulateQuarter, simulateRun, type SimOptions } from './simulate.js';
import { CONCEPTS } from './concepts.js';
import type { ConceptId } from './types.js';

export type ClauseKey = 'variableShare' | 'weights' | 'curve' | 'cap' | 'accountRule' | 'complaintGate' | 'clawback' | 'audit' | 'ratchet' | 'tournament';
export const ALL_CLAUSES: ClauseKey[] = ['variableShare', 'weights', 'curve', 'cap', 'accountRule', 'complaintGate', 'clawback', 'audit', 'ratchet', 'tournament'];

export interface Scenario {
  id: string;
  seed: number;
  /** The quarter the player designs and is scored on. */
  quarter: Quarter;
  /** Plans already in force for quarters 1..quarter−1 (simulated first). */
  history: Plan[];
  /** The plan the player starts from. */
  start: Plan;
  /** Clauses the player may change; the rest stay as in `start`. */
  open: ClauseKey[];
  /** Measures the player may put weight on. */
  metrics: Metric[];
  /** Modifiers applied on top of whatever the player writes (Daily Desk twists). */
  forced?: Partial<Plan>;
  /** RMs the screen focuses on (display only: the whole desk is always simulated). */
  focus?: string[];
}

export const DEFAULT_SCENARIO: Scenario = {
  id: 'default', seed: DEFAULT_SEED, quarter: 1, history: [], start: DEFAULT_PLAN, open: ALL_CLAUSES, metrics: METRICS,
};

/** The player's plan as the engine will run it: closed clauses reset, banned measures dropped, modifiers applied. */
export function applyScenario(s: Scenario, plan: Plan): Plan {
  const out: Plan = { ...s.start };
  for (const c of s.open) (out as unknown as Record<string, unknown>)[c] = (plan as unknown as Record<string, unknown>)[c];
  const weights: Plan['weights'] = {};
  for (const [m, w] of Object.entries(out.weights) as [Metric, number][]) if (s.metrics.includes(m) && w > 0) weights[m] = w;
  out.weights = weights;
  return sanitisePlan({ ...out, ...(s.forced ?? {}), weights: s.forced?.weights ?? weights });
}

/** State at the start of the scenario's quarter. */
export function scenarioState(s: Scenario): GameState {
  let st = createInitialState(s.seed);
  for (let i = 0; i < s.quarter - 1; i++) st = simulateQuarter(st, s.history[i] ?? s.start, { counterfactuals: false }).next;
  return st;
}

/** Full-cycle value of one quarter's work: what the plan really earned the bank, including costs that land later. */
export function quarterValue(r: QuarterResult): number {
  return Math.round(r.rms.reduce((a, x) => a + x.trueValueOrigin, 0) * 10) / 10;
}

export interface ScenarioPlay { plan: Plan; result: QuarterResult; next: GameState; value: number }

export function playScenario(s: Scenario, plan: Plan, opts: SimOptions = {}, state?: GameState): ScenarioPlay {
  const p = applyScenario(s, plan);
  const { result, next } = simulateQuarter(state ?? scenarioState(s), p, opts);
  return { plan: p, result, next, value: quarterValue(result) };
}

/** A whole year from quarter 1 under a scenario (default scenario = the original game). */
export function runScenario(s: Scenario, plans: Plan[], opts: SimOptions = {}): QuarterResult[] {
  return simulateRun(plans.map((p) => applyScenario(s, p)), s.seed, opts);
}

/** The theory-informed plan, restricted to what the scenario lets the player change. */
export function referencePlanFor(s: Scenario): Plan {
  return applyScenario(s, REFERENCE_PLANS.theoryInformed);
}

export interface Stars { start: number; best: number; one: number; two: number; three: number }

/**
 * Star thresholds are computed, not hand-set. One star: beat the plan you were handed.
 * Two: close 45% of the gap to the best known plan. Three: close 80% of it.
 * "Best known" is the better of the theory-informed plan (restricted to the open clauses)
 * and the chapter's target plan, found by a random search and checked in tests.
 */
export function starThresholds(s: Scenario, state?: GameState, target?: Plan): Stars {
  const st = state ?? scenarioState(s);
  const start = playScenario(s, s.start, { counterfactuals: false }, st).value;
  let best = playScenario(s, referencePlanFor(s), { counterfactuals: false }, st).value;
  if (target) best = Math.max(best, playScenario(s, target, { counterfactuals: false }, st).value);
  const gap = Math.max(2, best - start);
  const r1 = (x: number) => Math.round(x * 10) / 10;
  return { start, best, one: r1(start + 0.1), two: r1(start + 0.45 * gap), three: r1(start + 0.8 * gap) };
}

export function starsFor(value: number, t: Stars): 0 | 1 | 2 | 3 {
  return value >= t.three ? 3 : value >= t.two ? 2 : value >= t.one ? 1 : 0;
}

// ------------------------------------------------------------------------------------------
// Whisper network: office gossip about what the desk will do under a draft plan.
// It runs the real engine on the draft, so a whisper is never a lie, and it costs an Insight token.
// ------------------------------------------------------------------------------------------

const GOSSIP: Partial<Record<ReasonCode, (name: string) => string>> = {
  ACCOUNTS_CHEAP: (n) => `${n} has been asking ops for a fresh stack of account-opening forms.`,
  PUSH_PAYS: (n) => `${n} printed the high-commission product sheet. Twice.`,
  SERVICE_UNPAID: (n) => `${n} cancelled three client reviews next month. “No time.”`,
  AT_CAP: (n) => `${n} says there's no point selling past the cap.`,
  BELOW_CLIFF: (n) => `${n} thinks the cliff is out of reach and has stopped trying.`,
  SANDBAGGED: (n) => `${n} is sitting on a few signed forms “for next quarter”.`,
  PULLED_FORWARD: (n) => `${n} is calling next quarter's clients already.`,
  RATCHET_FEAR: (n) => `${n} doesn't want to beat target by too much. “They'll just raise it.”`,
  TEAM_FREE_RIDE: (n) => `${n} has worked out the team number pays the same either way.`,
  HELPING_TEAM: (n) => `${n} is passing leads around the desk.`,
  CROWDED_OUT: (n) => `${n} says the job is starting to feel like a sales target.`,
  UNDERPAID: (n) => `${n} took a call from a recruiter at lunch.`,
  CLAWBACK_DETERRED: (n) => `${n} is reading the take-back rule very carefully.`,
  AUDIT_DETERRED: (n) => `${n} heard the auditors are coming and tidied the files.`,
};
const PRIORITY: ReasonCode[] = ['ACCOUNTS_CHEAP', 'PUSH_PAYS', 'TEAM_FREE_RIDE', 'PULLED_FORWARD', 'SANDBAGGED', 'RATCHET_FEAR', 'UNDERPAID', 'SERVICE_UNPAID', 'CROWDED_OUT', 'BELOW_CLIFF', 'AT_CAP', 'CLAWBACK_DETERRED', 'AUDIT_DETERRED', 'HELPING_TEAM'];

export interface Whisper { rmId: string; name: string; line: string; reason: ReasonCode | null }

export function whisper(s: Scenario, plan: Plan, state?: GameState): Whisper {
  const { result } = playScenario(s, plan, { counterfactuals: false }, state);
  const ranked = [...result.rms].sort((a, b) => a.trueValueOrigin - b.trueValueOrigin);
  for (const code of PRIORITY) {
    const rm = ranked.find((r) => r.reasons.includes(code));
    if (rm && GOSSIP[code]) {
      const first = rm.name.split(' ')[0];
      return { rmId: rm.rmId, name: rm.name, line: GOSSIP[code]!(first), reason: code };
    }
  }
  const rm = ranked[ranked.length - 1];
  return { rmId: rm.rmId, name: rm.name, line: `${rm.name.split(' ')[0]} seems happy with the plan. Nobody is gossiping.`, reason: null };
}

// ------------------------------------------------------------------------------------------
// Gamification events: facts the progression layer reacts to. Derived, never fed back.
// ------------------------------------------------------------------------------------------

export type ProgressEvent =
  | { type: 'quarter_played'; quarter: number; value: number }
  | { type: 'positive_quarter'; value: number }
  | { type: 'concept_discovered'; concept: ConceptId; name: string }
  | { type: 'gaming_spotted'; flag: string }
  | { type: 'no_gaming' }
  | { type: 'resignation'; rmId: string }
  | { type: 'regulator'; penalty: number }
  | { type: 'everyone_positive' }
  | { type: 'cap_hit'; count: number };

export function progressEvents(r: QuarterResult): ProgressEvent[] {
  const ev: ProgressEvent[] = [];
  const value = quarterValue(r);
  ev.push({ type: 'quarter_played', quarter: r.quarter, value });
  if (value > 0) ev.push({ type: 'positive_quarter', value });
  for (const c of r.conceptsEncountered) ev.push({ type: 'concept_discovered', concept: c, name: CONCEPTS[c].name });
  for (const f of r.gamingFlags) ev.push({ type: 'gaming_spotted', flag: f.id });
  if (!r.gamingFlags.length) ev.push({ type: 'no_gaming' });
  for (const rm of r.rms) if (rm.resigned) ev.push({ type: 'resignation', rmId: rm.rmId });
  if (r.desk.inspection && r.desk.inspection.penalty > 0) ev.push({ type: 'regulator', penalty: r.desk.inspection.penalty });
  if (r.rms.every((x) => x.trueValueOrigin > 0)) ev.push({ type: 'everyone_positive' });
  const capped = r.rms.filter((x) => x.atCap).length;
  if (capped) ev.push({ type: 'cap_hit', count: capped });
  return ev;
}

// ------------------------------------------------------------------------------------------
// Daily Desk: one scenario per IST date, the same for everyone.
// ------------------------------------------------------------------------------------------

export interface Modifier { id: string; name: string; text: string; apply: (s: Scenario) => Scenario }

const m = (id: string, name: string, text: string, apply: (s: Scenario) => Scenario): Modifier => ({ id, name, text, apply });
const force = (p: Partial<Plan>) => (s: Scenario): Scenario => ({ ...s, forced: { ...(s.forced ?? {}), ...p }, open: s.open.filter((c) => !(c in p)) });
const ban = (metric: Metric) => (s: Scenario): Scenario => ({ ...s, metrics: s.metrics.filter((x) => x !== metric) });
const at = (q: Quarter) => (s: Scenario): Scenario => ({ ...s, quarter: q });

export const MODIFIERS: Modifier[] = [
  m('peak', 'Peak season', 'Quarter 3: demand is up and hard-selling pays 15% more.', at(3)),
  m('yearend', 'Year end', 'You are writing the Q4 plan.', at(4)),
  m('fresh', 'Fresh start', 'You are writing the Q1 plan.', at(1)),
  m('second', 'Second quarter', 'You are writing the Q2 plan, after a status-quo Q1.', at(2)),
  m('nocap', 'No ceiling', 'Head office has removed the cap.', force({ cap: 3.0 })),
  m('tightcap', 'Tight cap', 'Bonuses stop at 125% of target.', force({ cap: 1.25 })),
  m('cliff', 'The cliff', 'Bonus pays nothing below 90% of target.', force({ curve: 'cliff' })),
  m('accel', 'Accelerator', 'Every point over target pays double.', force({ curve: 'accelerator' })),
  m('heavy', 'Commission culture', 'Half of pay is bonus, fixed by HR.', force({ variableShare: 0.5 })),
  m('light', 'Salary culture', 'Only 20% of pay can be bonus.', force({ variableShare: 0.2 })),
  m('nosales', 'Sales-blind', 'You may not pay on sales.', ban('premium')),
  m('noacc', 'Accounts off the menu', 'You may not pay on new accounts.', ban('accounts')),
  m('nohappy', 'Survey broken', 'The happy-customer survey is offline.', ban('csat')),
  m('nostick', 'Late data', 'Policies-that-stick data isn’t ready.', ban('persistency')),
  m('noteam', 'Solo desk', 'No team measure this quarter.', ban('team')),
  m('strict', 'Funded only', 'Only funded accounts count, by order of ops.', force({ accountRule: 'strict' })),
  m('loose', 'Count everything', 'Ops will count every account opened.', force({ accountRule: 'off' })),
  m('gate', 'Complaint gate', 'Any complaints wipe the bonus.', force({ complaintGate: true })),
  m('clawfull', 'Full take-back', 'Bonus on mis-sold policies is taken back.', force({ clawback: 1 })),
  m('noclaw', 'No take-backs', 'Legal won’t allow take-backs this year.', force({ clawback: 0 })),
  m('forensic', 'Forensic audit', 'Auditors will check every file (and bill you for it).', force({ audit: 1 })),
  m('noaudit', 'No audits', 'The audit budget went to the offsite.', force({ audit: 0 })),
  m('ratchet', 'Rising targets', 'Beat target and next quarter’s target rises.', force({ ratchet: 1 })),
  m('prize', 'Top-performer prize', 'A ₹0.5L prize for the best score.', force({ tournament: true })),
  m('noprize', 'No prizes', 'HR has banned leaderboards.', force({ tournament: false })),
  m('seedA', 'Rainy week', 'Footfall is different today.', (s) => ({ ...s, seed: s.seed + 101 })),
  m('seedB', 'Festival week', 'Customers are in a buying mood. Or not.', (s) => ({ ...s, seed: s.seed + 202 })),
  m('focusAV', 'Ananya vs Vikram', 'The spotlight is on Ananya and Vikram.', (s) => ({ ...s, focus: ['ananya', 'vikram'] })),
  m('focusMR', 'The old guard', 'The spotlight is on Meera and Rohan.', (s) => ({ ...s, focus: ['meera', 'rohan'] })),
  m('focusFJ', 'Climber and helper', 'The spotlight is on Farah and Joseph.', (s) => ({ ...s, focus: ['farah', 'joseph'] })),
  m('lockcurve', 'Curve set by HR', 'The payout curve is locked as linear.', force({ curve: 'linear' })),
  m('halfaudit', 'Standard audit', 'Standard audits are already booked.', force({ audit: 0.5 })),
];

/** YYYY-MM-DD in India Standard Time (UTC+5:30, no daylight saving). */
export function istDate(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + 330 * 60_000);
  return ist.toISOString().slice(0, 10);
}

export function dailySeed(date: string): number {
  let h = 2166136261;
  for (const ch of date) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) % 1_000_000_007;
}

const SQ = REFERENCE_PLANS.statusQuo;

export function dailyScenario(date: string): { scenario: Scenario; modifiers: Modifier[] } {
  const seed = dailySeed(date);
  const rnd = mulberry32(seed);
  const quarterMods = MODIFIERS.filter((x) => ['peak', 'yearend', 'fresh', 'second'].includes(x.id));
  const others = MODIFIERS.filter((x) => !quarterMods.includes(x));
  const qm = quarterMods[Math.floor(rnd() * quarterMods.length)];
  const picks: Modifier[] = [qm];
  while (picks.length < 3) {
    const c = others[Math.floor(rnd() * others.length)];
    if (!picks.includes(c) && !picks.some((p) => p.id.slice(0, 4) === c.id.slice(0, 4))) picks.push(c);
  }
  let s: Scenario = { id: `daily-${date}`, seed: 20261215 + (seed % 997), quarter: 1, history: [SQ, SQ, SQ], start: SQ, open: ALL_CLAUSES, metrics: METRICS };
  for (const p of picks) s = p.apply(s);
  return { scenario: s, modifiers: picks };
}
