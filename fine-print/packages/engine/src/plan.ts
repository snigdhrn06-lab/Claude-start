import type { Metric, Plan } from './types.js';

export const METRICS: Metric[] = ['premium', 'accounts', 'csat', 'persistency', 'team'];

export const METRIC_LABEL: Record<Metric, string> = {
  premium: 'Premium',
  accounts: 'Accounts',
  csat: 'CSAT',
  persistency: 'Persistency',
  team: 'Team premium',
};

export const AUDIT_COST: Record<number, number> = { 0: 0, 0.25: 0.5, 0.5: 1.0, 1: 2.5 };
export const AUDIT_LABEL: Record<number, string> = { 0: 'no', 0.25: 'light', 0.5: 'standard', 1: 'forensic' };

/** Plan in force in the baseline quarter (Q0). */
export const BASELINE_PLAN: Plan = {
  variableShare: 0.2,
  weights: { premium: 1 },
  curve: 'linear',
  cap: 1.5,
  accountRule: 'off',
  complaintGate: false,
  clawback: 0,
  audit: 0,
  ratchet: 0,
  tournament: false,
};

/** The student's default plan when they first open the plan desk. */
export const DEFAULT_PLAN: Plan = {
  variableShare: 0.3,
  weights: { premium: 0.6, accounts: 0.4 },
  curve: 'linear',
  cap: 2.0,
  accountRule: 'off',
  complaintGate: false,
  clawback: 0,
  audit: 0,
  ratchet: 0,
  tournament: false,
};

export interface NormalisedWeights {
  premium: number;
  accounts: number;
  csat: number;
  persistency: number;
  team: number;
  total: number; // raw sum before normalisation
}

/** Weights that don't sum to 1 are normalised; empty weights mean no variable pay. */
export function normaliseWeights(w: Plan['weights']): NormalisedWeights {
  const raw = METRICS.map((m) => Math.max(0, Number(w[m] ?? 0) || 0));
  const total = raw.reduce((a, b) => a + b, 0);
  const n = (i: number) => (total > 0 ? raw[i] / total : 0);
  return { premium: n(0), accounts: n(1), csat: n(2), persistency: n(3), team: n(4), total };
}

const CAPS = [1.25, 1.5, 2.0, 3.0] as const;
const CLAW = [0, 0.5, 1] as const;
const AUD = [0, 0.25, 0.5, 1] as const;
const RAT = [0, 0.5, 1] as const;

function nearest<T extends number>(opts: readonly T[], x: number): T {
  let best = opts[0];
  for (const o of opts) if (Math.abs(o - x) < Math.abs(best - x)) best = o;
  return best;
}

/** Coerce any plan-like object into a valid Plan (used for saved state and the sweep). */
export function sanitisePlan(p: Partial<Plan>): Plan {
  const v = Math.round(Math.min(0.6, Math.max(0, Number(p.variableShare ?? 0.3))) * 20) / 20;
  const w = normaliseWeights(p.weights ?? {});
  const weights: Plan['weights'] = {};
  for (const m of METRICS) if (w[m] > 0) weights[m] = w[m];
  return {
    variableShare: v,
    weights,
    curve: p.curve === 'cliff' || p.curve === 'accelerator' ? p.curve : 'linear',
    cap: nearest(CAPS, Number(p.cap ?? 2)),
    accountRule: p.accountRule === 'strict' ? 'strict' : 'off',
    complaintGate: !!p.complaintGate,
    clawback: nearest(CLAW, Number(p.clawback ?? 0)),
    audit: nearest(AUD, Number(p.audit ?? 0)),
    ratchet: nearest(RAT, Number(p.ratchet ?? 0)),
    tournament: !!p.tournament,
  };
}

/** Payout curve f(S), then the cap. Max f is 3 even with "no cap". */
export function payout(S: number, curve: Plan['curve'], cap: number): number {
  let f: number;
  if (curve === 'cliff') f = S >= 0.9 ? S : 0;
  else if (curve === 'accelerator') f = S <= 1 ? S : 1 + 1.5 * (S - 1);
  else f = S;
  if (f < 0) f = 0;
  return Math.min(f, cap);
}

export function plansEqual(a: Plan, b: Plan): boolean {
  return JSON.stringify(sanitisePlan(a)) === JSON.stringify(sanitisePlan(b));
}

/** Which clauses are open in which quarter (UI schedule; the engine accepts any plan). */
export const CLAUSE_OPENS: Record<string, number> = {
  variableShare: 1, weights: 1, curve: 1, cap: 1,
  accountRule: 2, complaintGate: 2, persistency: 2, team: 2,
  clawback: 3, audit: 3, ratchet: 3, tournament: 3,
};
