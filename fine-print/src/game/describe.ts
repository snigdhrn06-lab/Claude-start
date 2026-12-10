import { applyScenario, normaliseWeights, METRICS, type Plan, type Scenario, type QuarterResult } from '../engine';
import { metricLabel } from '../content/terms';

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** One plain-language paragraph describing the plan as the engine will run it. */
export function planSentence(raw: Plan, s: Scenario): string {
  const p = applyScenario(s, raw);
  const w = normaliseWeights(p.weights);
  const parts = METRICS.filter((m) => w[m] > 0).map((m) => `${pct(w[m])} on ${metricLabel(m).toLowerCase()}`);
  if (p.variableShare === 0 || !parts.length) return 'Everyone is on salary. Nothing is measured, so nothing is gamed, and nothing is pushed.';
  const out = [`${pct(p.variableShare)} of pay is bonus. It pays ${parts.join(', ')}.`];
  out.push(p.curve === 'cliff' ? 'Below 90% of target the bonus is zero.' : p.curve === 'accelerator' ? 'Above target, every point pays one and a half times.' : 'It pays in a straight line.');
  out.push(p.cap >= 3 ? 'There is no cap.' : `It stops at ${pct(p.cap)} of target.`);
  if (p.accountRule === 'strict') out.push('Only funded accounts count.');
  if (p.complaintGate) out.push('Too many complaints wipe the bonus.');
  if (p.clawback > 0) out.push(`${p.clawback === 1 ? 'All' : 'Half'} of the bonus on bad sales is taken back later.`);
  if (p.audit > 0) out.push(`${p.audit === 1 ? 'Forensic' : p.audit === 0.5 ? 'Standard' : 'Light'} audits check the files.`);
  if (p.ratchet > 0) out.push('Beating target raises next quarter’s target.');
  if (p.tournament) out.push('The top scorer wins a prize.');
  return out.join(' ');
}

export const lakh = (x: number) => `${x < 0 ? '−' : ''}₹${Math.abs(x).toFixed(1)}L`;
export const signedLakh = (x: number) => `${x > 0 ? '+' : x < 0 ? '−' : '±'}₹${Math.abs(x).toFixed(1)}L`;

export function topBonusRm(r: QuarterResult) {
  return [...r.rms].sort((a, b) => b.bonus - a.bonus || a.slot - b.slot)[0];
}
