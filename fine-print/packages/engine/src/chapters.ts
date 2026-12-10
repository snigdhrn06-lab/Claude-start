// Chapter presets. Each one isolates a lesson; its calibration test checks the lesson shows up.
import type { Plan } from './types.js';
import { REFERENCE_PLANS } from './reference.js';
import { DEFAULT_SEED } from './rng.js';
import type { Scenario } from './scenario.js';

const SQ: Plan = REFERENCE_PLANS.statusQuo;

export interface Chapter {
  n: number;
  id: string;
  title: string;
  hook: string;
  lesson: string;
  /** Chapter 1 is the full four-quarter year; the others are one designed quarter. */
  kind: 'tutorial' | 'year' | 'quarter';
  scenario: Scenario;
  /** A strong plan found by random search (scripts in DECISIONS.md); sets the three-star bar. */
  target?: Plan;
}

export const CHAPTERS: Chapter[] = [
  {
    n: 0, id: 'tutorial', title: 'First day', kind: 'tutorial',
    hook: 'Two RMs, one dial. What could go wrong?',
    lesson: 'Paying for what is easy to count gets you more of the counting, not more of the thing.',
    scenario: { id: 'ch0', seed: DEFAULT_SEED, quarter: 1, history: [], start: SQ, open: ['weights'], metrics: ['premium', 'accounts'], focus: ['ananya', 'vikram'] },
    target: { ...SQ, weights: { premium: 0.9, accounts: 0.1 } },
  },
  {
    n: 1, id: 'desk', title: 'The desk', kind: 'year',
    hook: 'Six RMs, four quarters, one bonus plan.',
    lesson: 'Every clause you add closes one loophole and can open another.',
    scenario: { id: 'ch1', seed: DEFAULT_SEED, quarter: 1, history: [], start: SQ, open: ['variableShare', 'weights', 'curve', 'cap', 'accountRule', 'complaintGate', 'clawback', 'audit', 'ratchet', 'tournament'], metrics: ['premium', 'accounts', 'csat', 'persistency', 'team'] },
  },
  {
    n: 2, id: 'ghosts', title: 'Ghost town', kind: 'quarter',
    hook: 'Last quarter the desk opened a record number of accounts. Most are empty.',
    lesson: 'Close a loophole and the effort moves to the next cheapest way to score.',
    scenario: { id: 'ch2', seed: DEFAULT_SEED, quarter: 2, history: [SQ], start: SQ, open: ['variableShare', 'weights', 'accountRule', 'complaintGate'], metrics: ['premium', 'accounts', 'csat', 'persistency'], focus: ['vikram', 'ananya'] },
    target: { ...SQ, variableShare: 0.5, weights: { accounts: 0.35, csat: 0.55, persistency: 0.1 }, accountRule: 'strict' }
  },
  {
    n: 3, id: 'season', title: 'Season of the hard sell', kind: 'quarter',
    hook: 'Peak season. Hard-selling pays 15% more and complaints arrive later.',
    lesson: 'Costs that arrive later need rules that reach back: take-backs and audits.',
    scenario: { id: 'ch3', seed: DEFAULT_SEED, quarter: 3, history: [SQ, SQ], start: SQ, open: ['variableShare', 'weights', 'cap', 'accountRule', 'clawback', 'audit'], metrics: ['premium', 'accounts', 'csat', 'persistency'], focus: ['ananya', 'farah'] },
    target: { ...SQ, variableShare: 0.5, weights: { accounts: 0.15, csat: 0.85 }, cap: 1.25, accountRule: 'strict', audit: 1 }
  },
  {
    n: 4, id: 'allhands', title: 'All hands', kind: 'quarter',
    hook: 'Year end. Every clause is open, including the team.',
    lesson: 'Balanced measures, modest pay power and rules with teeth beat any single clever metric.',
    scenario: { id: 'ch4', seed: DEFAULT_SEED, quarter: 4, history: [SQ, SQ, SQ], start: SQ, open: ['variableShare', 'weights', 'curve', 'cap', 'accountRule', 'complaintGate', 'clawback', 'audit', 'ratchet', 'tournament'], metrics: ['premium', 'accounts', 'csat', 'persistency', 'team'], focus: ['joseph', 'meera'] },
    target: { ...SQ, variableShare: 0.3, weights: { premium: 0.15, accounts: 0.2, csat: 0.65 }, cap: 1.5, accountRule: 'strict', complaintGate: true, audit: 0.5, tournament: true }
  },
];

export const chapterById = (n: number) => CHAPTERS.find((c) => c.n === n);
