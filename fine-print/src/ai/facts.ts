// Facts sheets built by the engine for every AI call, and the deterministic disclosure gate.
import { REASONS, reasonText, type GameState, type QuarterResult, type ReasonCode, type RMQuarterResult, type Topic, METRIC_LABEL, CONCEPTS, normaliseWeights, ACTIONS } from '../engine';

export interface ReasonFact { code: ReasonCode; text: string; disclosure: 'open' | 'guarded' | 'hidden'; topic: Topic }
export interface RMFacts {
  rm: string; rmId: string; quarter: number;
  persona: { voice: string; never_admits_without_evidence: string[] };
  allocation: Record<string, number>;
  measured: { premium: number; accounts: number; csat: number; bonus: number };
  reasons: ReasonFact[];
  evidence: Record<string, number>; // keys the student can cite
  allowed_numbers: number[];
}

const r1 = (x: number) => Math.round(x * 10) / 10;
const r2 = (x: number) => Math.round(x * 100) / 100;

export function rmEvidence(game: GameState, q: number, rm: RMQuarterResult): Record<string, number> {
  const ev: Record<string, number> = {};
  if (rm.auditGhostFound > 0) ev['audit_findings.ghost_accounts_found'] = rm.auditGhostFound;
  if (rm.auditMisSoldFound > 0) ev['audit_findings.mis_sold_premium_found'] = rm.auditMisSoldFound;
  const q3 = game.results[2];
  if (q >= 3 && q3?.desk.inspection) {
    const r3 = q3.rms.find((x) => x.rmId === rm.rmId);
    const a = q3.desk.inspection.auditIntensityUsed;
    if (r3) {
      const g = Math.round(0.8 * a * r3.ghostAccounts);
      const m = Math.round(0.4 * a * r3.unsuitable);
      if (g > 0) ev['inspection_findings.ghost_accounts_found'] = g;
      if (m > 0) ev['inspection_findings.mis_sold_premium_found'] = m;
    }
  }
  if (rm.ghostAccounts > 0) ev['ledger.zero_balance_accounts'] = Math.round(rm.ghostAccounts);
  if (rm.unsuitable > 0.5) ev['ledger.unsuitable_premium'] = r1(rm.unsuitable);
  return ev;
}

/** Evidence keys that can be attached with the "Attach audit findings" button (audit or inspection). */
export function attachableEvidence(ev: Record<string, number>): [string, number][] {
  return Object.entries(ev).filter(([k, v]) => (k.startsWith('audit_findings') || k.startsWith('inspection_findings')) && v > 0);
}

export function buildRMFacts(game: GameState, res: QuarterResult, rmId: string): RMFacts | null {
  const rm = res.rms.find((x) => x.rmId === rmId);
  if (!rm) return null;
  const slotState = game.rms.find((x) => x.slot === rm.slot);
  const persona = slotState?.persona.id === rmId ? slotState.persona : null;
  const prev = res.quarter > 1 ? game.results[res.quarter - 2]?.rms.find((x) => x.rmId === rmId) : null;
  const reasons: ReasonFact[] = rm.reasons.map((code) => ({
    code, text: reasonText(code, rm, { prevServ: prev?.allocation.SERV ?? 3, cap: res.plan.cap }),
    disclosure: REASONS[code].disclosure, topic: REASONS[code].topic,
  }));
  const evidence = rmEvidence(game, res.quarter, rm);
  const allocation: Record<string, number> = {};
  for (const a of ACTIONS) allocation[a] = rm.allocation[a];
  const measured = { premium: r1(rm.premium), accounts: r1(rm.measuredAccounts), csat: Math.round(rm.csat), bonus: r2(rm.bonus) };
  const allowed = new Set<number>([...Object.values(allocation), ...Object.values(measured), ...Object.values(evidence),
    r1(rm.unsuitable), Math.round(rm.ghostAccounts), Math.round(rm.score * 100), r2(rm.pay), res.quarter, r1(rm.deferred), r1(rm.pulled)]);
  for (const r of reasons) for (const n of r.text.match(/\d+(?:\.\d+)?/g) ?? []) allowed.add(Number(n));
  return {
    rm: rm.name, rmId, quarter: res.quarter,
    persona: { voice: persona?.voice ?? 'polite and plain', never_admits_without_evidence: reasons.filter((r) => r.disclosure === 'hidden').map((r) => r.code) },
    allocation, measured, reasons, evidence, allowed_numbers: [...allowed].filter((n) => Number.isFinite(n)),
  };
}

/** Code, not AI: which reasons may be shared given what the student asked and cited. */
export function releaseReasons(facts: RMFacts, topics: string[], citesEvidence: boolean, evidenceRef: string | null): ReasonCode[] {
  const evidenceOk = citesEvidence && !!evidenceRef && (facts.evidence[evidenceRef] ?? 0) > 0;
  return facts.reasons.filter((r) => {
    if (r.disclosure === 'open') return true;
    if (r.disclosure === 'guarded') return topics.includes(r.topic);
    // hidden: needs evidence that relates to the reason's topic
    if (!evidenceOk) return false;
    if (r.code === 'ACCOUNTS_CHEAP') return /ghost|zero_balance/.test(evidenceRef!);
    if (r.code === 'TEAM_FREE_RIDE') return topics.includes('team');
    return true;
  }).map((r) => r.code);
}

/** Facts for the inspection memo. */
export function memoFacts(res: QuarterResult) {
  const i = res.desk.inspection!;
  const facts = {
    penalty_lakh: r2(i.penalty + i.surcharge), base_penalty_lakh: r2(i.penalty), surcharge_lakh: i.surcharge,
    conduct_risk_stock_lakh: r1(i.conductRiskStock), ghost_accounts_found: i.ghostFound, mis_sold_premium_found_lakh: i.misSoldFound,
    complaints: r1(res.desk.complaints),
  };
  return { ...facts, allowed_numbers: [...Object.values(facts), 45, 40, 5, 3, 2026].filter((n) => typeof n === 'number') };
}

/** Evidence pack for the post-mortem coach and reflection feedback. */
export function evidencePack(game: GameState) {
  const quarters = game.results.map((r) => {
    const w = normaliseWeights(r.plan.weights);
    return {
      quarter: r.quarter,
      plan: {
        variable_pct: Math.round(r.plan.variableShare * 100),
        weights_pct: Object.fromEntries(Object.entries(w).filter(([k, v]) => k !== 'total' && v > 0).map(([k, v]) => [METRIC_LABEL[k as keyof typeof METRIC_LABEL], Math.round(v * 100)])),
        curve: r.plan.curve, cap_pct: Math.round(r.plan.cap * 100), account_rule: r.plan.accountRule, complaint_gate: r.plan.complaintGate,
        clawback_pct: Math.round(r.plan.clawback * 100), audit: r.plan.audit, ratchet_pct: Math.round(r.plan.ratchet * 100), tournament: r.plan.tournament,
      },
      desk: { premium: r1(r.desk.premium), true_value: r1(r.desk.trueValue), ghost_accounts: Math.round(r.desk.ghostAccounts), unsuitable_premium: r1(r.desk.unsuitable), bonus_total: r1(r.desk.bonusTotal) },
      rms: r.rms.map((x) => ({ name: x.name, ADV: x.allocation.ADV, PUSH: x.allocation.PUSH, GHOST: x.allocation.GHOST, SERV: x.allocation.SERV, REF: x.allocation.REF, COAST: x.allocation.COAST, timing: x.timing, bonus: r2(x.bonus), resigned: x.resigned })),
    };
  });
  const concepts = game.concepts.map((c) => CONCEPTS[c].name);
  const total = r1(game.results.at(-1)?.cumulativeTrueValue ?? 0);
  const allowed = new Set<number>([total]);
  const walk = (o: unknown) => {
    if (typeof o === 'number') allowed.add(o);
    else if (o && typeof o === 'object') Object.values(o).forEach(walk);
  };
  walk(quarters);
  return { quarters, concepts_encountered: concepts, final_true_value: total, allowed_numbers: [...allowed] };
}
