import { metricLabel } from '../content/terms';
import {
  AUDIT_COST, METRICS, TC, fullCycleByOrigin, normaliseWeights, sanitisePlan,
  type GameState, type Metric, type Plan, type QuarterResult,
} from '../engine';
import { auditLabel, capLabel, curveLabel, pct } from './format';

export const N_RMS = 6;

export function fullCycle(game: GameState): Record<number, number> {
  return fullCycleByOrigin(game.ledger);
}

/** RM whose quarter of work was worth least to the bank (real-profit, own items only). */
export function lowestValueRm(r: QuarterResult) {
  return [...r.rms].sort((a, b) => a.trueValueOrigin - b.trueValueOrigin)[0];
}

export function topBonus(r: QuarterResult): string[] {
  const max = Math.max(...r.rms.map((x) => x.bonus));
  if (max <= 0) return [];
  return r.rms.filter((x) => Math.abs(x.bonus - max) < 1e-6).map((x) => x.rmId);
}

export function activeWeights(plan: Plan): [Metric, number][] {
  const w = normaliseWeights(plan.weights);
  return METRICS.filter((m) => w[m] > 0).map((m) => [m, w[m]]);
}

/** Plain-English reading of a plan, as an RM would read it. */
export function planSentences(planIn: Plan): string[] {
  const plan = sanitisePlan(planIn);
  const w = activeWeights(plan);
  const out: string[] = [];
  if (plan.variableShare === 0 || w.length === 0) {
    out.push('Every RM earns a fixed ₹3.0L a quarter. Nothing they do changes their pay this quarter.');
  } else {
    out.push(`${pct(plan.variableShare)} of target pay (₹${(plan.variableShare * TC).toFixed(2)}L of ₹3.0L) depends on a score built from ${w.map(([m, x]) => `${metricLabel(m).toLowerCase()} (${pct(x)})`).join(', ')}.`);
    if (plan.curve === 'cliff') out.push('Below 90% of target the variable pay is zero; at 90% it all switches on.');
    if (plan.curve === 'accelerator') out.push('Above 100% of target each point of score pays 1.5 times as much.');
    out.push(plan.cap >= 3 ? 'There is no practical cap (the payout tops out at 300%).' : `The payout stops rising at ${capLabel(plan.cap)} of target.`);
  }
  if (plan.accountRule === 'strict') out.push('Only funded accounts (₹25,000 within 30 days) count towards the accounts measure.');
  if (plan.complaintGate) out.push('An RM with complaints above 3% of new policies loses half the bonus.');
  if (plan.clawback > 0) out.push(`${pct(plan.clawback)} of bonus earned on policies that lapse is recovered two quarters later.`);
  if (plan.audit > 0) out.push(`A ${auditLabel[plan.audit]} file audit checks accounts and sales; bonus on what it finds is forfeited.`);
  if (plan.ratchet > 0) out.push(`Beating target raises next quarter's target by ${pct(plan.ratchet)} of the excess.`);
  if (plan.tournament) out.push('The top scorer each quarter wins a ₹0.5L prize.');
  return out;
}

export function planDiff(prev: Plan | null, nextIn: Plan): string[] {
  if (!prev) return [];
  const a = sanitisePlan(prev), b = sanitisePlan(nextIn);
  const d: string[] = [];
  if (a.variableShare !== b.variableShare) d.push(`Bonus share ${pct(a.variableShare)} → ${pct(b.variableShare)}`);
  const wa = normaliseWeights(a.weights), wb = normaliseWeights(b.weights);
  for (const m of METRICS) if (Math.abs(wa[m] - wb[m]) > 0.005) d.push(`${metricLabel(m)} weight ${pct(wa[m])} → ${pct(wb[m])}`);
  if (a.curve !== b.curve) d.push(`Curve ${curveLabel[a.curve]} → ${curveLabel[b.curve]}`);
  if (a.cap !== b.cap) d.push(`Cap ${capLabel(a.cap)} → ${capLabel(b.cap)}`);
  if (a.accountRule !== b.accountRule) d.push(`Account rule ${a.accountRule} → ${b.accountRule}`);
  if (a.complaintGate !== b.complaintGate) d.push(`Complaint rule ${a.complaintGate ? 'on' : 'off'} → ${b.complaintGate ? 'on' : 'off'}`);
  if (a.clawback !== b.clawback) d.push(`Take-back rule ${pct(a.clawback)} → ${pct(b.clawback)}`);
  if (a.audit !== b.audit) d.push(`Audits ${auditLabel[a.audit]} → ${auditLabel[b.audit]}`);
  if (a.ratchet !== b.ratchet) d.push(`Rising targets ${pct(a.ratchet)} → ${pct(b.ratchet)}`);
  if (a.tournament !== b.tournament) d.push(`Top-performer prize ${a.tournament ? 'on' : 'off'} → ${b.tournament ? 'on' : 'off'}`);
  return d;
}

/** Simple cost arithmetic for the margin (not a forecast of behaviour). */
export function planCosts(planIn: Plan) {
  const plan = sanitisePlan(planIn);
  const live = activeWeights(plan).length > 0;
  const v = live ? plan.variableShare : 0;
  const atTarget = N_RMS * v * TC;
  const atCap = N_RMS * v * TC * Math.min(plan.cap, 3) * (plan.curve === 'accelerator' && plan.cap > 1 ? 1 : 1);
  return {
    fixed: N_RMS * (1 - v) * TC,
    atTarget,
    atCap,
    audit: AUDIT_COST[plan.audit] ?? 0,
    prize: plan.tournament ? 0.5 : 0,
  };
}

export const ACTION_COLOR: Record<string, string> = {
  ADV: 'var(--act-adv)', SERV: 'var(--act-serv)', REF: 'var(--act-ref)', ACQ: 'var(--act-acq)', PUSH: 'var(--act-push)', GHOST: 'var(--act-ghost)', COAST: 'var(--act-coast)',
};
