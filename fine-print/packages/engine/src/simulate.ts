import { ACTIONS, BASELINE_ALLOC, DEMAND, PUSH_MULT, TC, WEEKS, allocL1 } from './actions.js';
import { chooseOption, type Choice, type ChoiceInput } from './choose.js';
import { makeRookie, PERSONAS } from './personas.js';
import { AUDIT_COST, BASELINE_PLAN, normaliseWeights, payout, plansEqual, sanitisePlan, type NormalisedWeights } from './plan.js';
import { quarterRng } from './rng.js';
import { K } from './constants.js';
import type {
  Allocation, BaselineSummary, ConceptId, GameEvent, GameState, GamingFlag, InspectionResult, LedgerItem,
  Plan, Quarter, QuarterResult, ReasonCode, RMQuarterResult, RMState, Timing,
} from './types.js';

export const HIRING_COST = 1.5;
export const PRIZE = 0.5;

// --------------------------------------------------------------------------------------------
// Measured outcomes of one allocation (no choice involved)
// --------------------------------------------------------------------------------------------

interface Outputs {
  premiumBase: number; premium: number; pulled: number; deferred: number; unsuitable: number;
  referral: number; genuine: number; ghost: number; measuredAccounts: number; csat: number;
}

function outputsFor(k: number, a: Allocation, tau: Timing, q: number, carryIn: number, strict: boolean, eps: number): Outputs {
  const d = DEMAND[q] ?? 1, m = PUSH_MULT[q] ?? 1;
  const premiumBase = k * d * (3 * a.ADV + 7 * m * a.PUSH + 0.5 * a.ACQ);
  const shift = tau * 0.2 * premiumBase;
  const pulled = tau === 1 ? shift : 0;
  const deferred = tau === -1 ? -shift : 0;
  const premium = Math.max(0, premiumBase + carryIn + shift);
  const referral = 4 * k * a.REF;
  const unsuitable = k * d * (0.15 * a.ADV + 4.9 * m * a.PUSH) + 0.05 * referral + 0.15 * pulled;
  const genuine = k * (0.4 * a.ADV + 2 * a.ACQ);
  const ghost = 6 * k * a.GHOST;
  const csat = Math.min(100, Math.max(0, 50 + 3 * a.ADV + 5 * a.SERV - 6 * a.PUSH + eps));
  return { premiumBase, premium, pulled, deferred, unsuitable, referral, genuine, ghost, measuredAccounts: strict ? genuine : genuine + ghost, csat };
}

function scoreOf(o: Outputs, w: NormalisedWeights, tP: number, tA: number, pers: number, tp: number, tT: number): number {
  return w.premium * o.premium / tP + w.accounts * o.measuredAccounts / tA + w.csat * o.csat / 80
    + w.persistency * pers / 0.97 + w.team * tp / tT;
}

function persistencyFor(rm: RMState, q: number): number {
  if (q <= 2) return 0.97;
  const h = rm.history[q - 2];
  if (!h || h.premium <= 0) return h ? 1 : 0.97;
  return 1 - 0.6 * h.unsuitable / h.premium;
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/** Share of conduct risk added in quarter `o` that the Q3 inspection will charge. */
export function inspectionShare(o: number): number {
  return o <= 3 ? K.inspectionRate * Math.pow(K.conductDecay, 3 - o) : 0;
}
/** Share of conduct risk added in quarter `o` that the end-of-game provision will charge. */
export function provisionShare(o: number): number {
  return K.provisionRate * Math.pow(K.conductDecay, 4 - o);
}

/**
 * Conduct-risk charges attributed to the quarter whose sales created them.
 * M_q is a decayed sum of each quarter's additions c_o = ΣU + ghostRisk·ΣH, so
 * 0.45·M_3 = Σ_o 0.45·decay^(3−o)·c_o exactly. Creating these as pending items at
 * origin makes the full-cycle value of every quarter visible from the start.
 */
function conductItems(q: number, rmId: string | undefined, U: number, H: number, ghostNet: number): LedgerItem[] {
  const c = U + K.ghostRisk * H;
  const tag = rmId ?? 'desk';
  const out: LedgerItem[] = [];
  if (c > 0 && q <= 3) out.push(item(`conduct-insp-${q}-${tag}`, 'Conduct risk: inspection share', -inspectionShare(q) * c, q, 3, rmId, 'inspection',
    `−${K.inspectionRate}·${K.conductDecay}^(3−q)·(U + ${K.ghostRisk}·H)`, { U, H, q }));
  if (c > 0) out.push(item(`conduct-prov-${q}-${tag}`, 'Conduct risk: year-end provision', -provisionShare(q) * c, q, 5, rmId, 'provision',
    `−${K.provisionRate}·${K.conductDecay}^(4−q)·(U + ${K.ghostRisk}·H)`, { U, H, q }));
  if (ghostNet > 0) out.push(item(`ghost-prov-${q}-${tag}`, 'Ghost accounts to close at year end', -K.ghostProvision * ghostNet, q, 5, rmId, 'provision',
    `−${K.ghostProvision} per ghost account still open`, { ghostAccounts: ghostNet }));
  return out;
}

/** Full-cycle value of each quarter's decisions as currently known (recognised + pending). Index = origin quarter. */
export function fullCycleByOrigin(ledger: LedgerItem[]): Record<number, number> {
  const out: Record<number, number> = {};
  for (const it of ledger) out[it.quarterOrigin] = (out[it.quarterOrigin] ?? 0) + it.amount;
  return out;
}

// --------------------------------------------------------------------------------------------
// Initial state and baseline (Quarter 0)
// --------------------------------------------------------------------------------------------

export function createInitialState(seed: number): GameState {
  const rms: RMState[] = PERSONAS.map((p, slot) => ({
    slot,
    persona: p,
    targetPremium: 13 * p.k,
    targetAccounts: 5.6 * p.k,
    lastAlloc: { ...BASELINE_ALLOC },
    lastTiming: 0,
    carryIn: 0,
    history: [{ premium: 13 * p.k, unsuitable: 0.6 * p.k }],
    lowPayStreak: 0,
    lastOutput: { premium: 13 * p.k, referral: 0, score: 1 },
    hiredQuarter: 0,
  }));

  // Baseline: last quarter's plan and allocation, computed by the engine.
  const w = normaliseWeights(BASELINE_PLAN.weights);
  const perRM: BaselineSummary['perRM'] = [];
  const ledger: LedgerItem[] = [];
  let prem = 0, acc = 0, csat = 0, bonus = 0, tv = 0, uns = 0;
  for (const rm of rms) {
    const k = rm.persona.k;
    const o = outputsFor(k, BASELINE_ALLOC, 0, 0, 0, false, 0);
    const S = scoreOf(o, w, rm.targetPremium, rm.targetAccounts, 0.97, 0, 1);
    const B = BASELINE_PLAN.variableShare * TC * payout(S, BASELINE_PLAN.curve, BASELINE_PLAN.cap);
    // Steady-state full-cycle value of a baseline quarter.
    const value = 0.2 * o.premium + 0.15 * o.genuine + 0.5 * BASELINE_ALLOC.SERV - (1 - BASELINE_PLAN.variableShare) * TC - B
      - 0.1 * o.unsuitable - 0.12 * o.unsuitable;
    perRM.push({ rmId: rm.persona.id, name: rm.persona.name, premium: o.premium, accounts: o.measuredAccounts, csat: o.csat, bonus: B, trueValue: value });
    prem += o.premium; acc += o.measuredAccounts; csat += o.csat / 6; bonus += B; tv += value; uns += o.unsuitable;

    // Baseline-era items still to land: Q0 remediation (Q1), Q−1 lapse (Q1), Q0 lapse (Q2).
    const U = o.unsuitable;
    ledger.push(item(`rem-0-${rm.persona.id}`, 'Remediation on earlier sales', -0.1 * U, 0, 1, rm.persona.id, 'remediation', '−0.10 × U', { U }));
    ledger.push(item(`lapse-m1-${rm.persona.id}`, 'Lapses on earlier sales', -0.12 * U, -1, 1, rm.persona.id, 'lapse', '−0.12 × U', { U }));
    ledger.push(item(`lapse-0-${rm.persona.id}`, 'Lapses on earlier sales', -0.12 * U, 0, 2, rm.persona.id, 'lapse', '−0.12 × U', { U }));
  }

  ledger.push(...conductItems(0, undefined, uns, 0, 0).map((it) => ({ ...it, label: `${it.label} (earlier sales)` })));

  return {
    seed,
    quarter: 0,
    rms,
    plans: [],
    results: [],
    ledger,
    conductRisk: uns, // M_0: one quarter of baseline unsuitable premium
    ghostStock: 0,
    lastPlan: BASELINE_PLAN,
    concepts: [],
    lastTrueValue: tv,
    rookieCount: 0,
    baseline: {
      allocation: { ...BASELINE_ALLOC }, plan: BASELINE_PLAN, premium: prem, measuredAccounts: acc, csat,
      serv: BASELINE_ALLOC.SERV * 6, bonusTotal: bonus, trueValue: tv, unsuitable: uns, perRM,
    },
  };
}

function item(id: string, label: string, amount: number, quarterOrigin: number, quarterRecognised: number, rmId: string | undefined,
  kind: LedgerItem['kind'], formula: string, inputs: Record<string, number>): LedgerItem {
  const rounded: Record<string, number> = {};
  for (const [k, v] of Object.entries(inputs)) rounded[k] = Math.round(v * 1000) / 1000;
  return { id, label, amount, quarterOrigin, quarterRecognised, rmId, kind, formula, inputs: rounded };
}

// --------------------------------------------------------------------------------------------
// One quarter
// --------------------------------------------------------------------------------------------

function choiceInputFor(rm: RMState, plan: Plan, w: NormalisedWeights, q: number, othersTeam: number, thr: number, targetTeam: number): ChoiceInput {
  return {
    persona: rm.persona,
    plan,
    w,
    d: DEMAND[q] ?? 1,
    m: PUSH_MULT[q] ?? 1,
    targetPremium: rm.targetPremium,
    targetAccounts: rm.targetAccounts,
    targetTeam,
    carryIn: rm.carryIn,
    persReported: persistencyFor(rm, q),
    othersTeam,
    tournamentThreshold: thr,
    lastAlloc: rm.lastAlloc,
  };
}

function secondHighestExcept(scores: number[], i: number): number {
  const others = scores.filter((_, j) => j !== i).sort((a, b) => b - a);
  return others.length >= 2 ? others[1] : -Infinity;
}

export interface SimOptions { counterfactuals?: boolean }

export function simulateQuarter(state: GameState, planIn: Plan, opts: SimOptions = {}): { result: QuarterResult; next: GameState } {
  const cf = opts.counterfactuals !== false;
  const plan = sanitisePlan(planIn);
  const q = (state.quarter + 1) as Quarter;
  if (q > 4) throw new Error('The game has only four quarters.');
  const rng = quarterRng(state.seed, q);
  const eps = state.rms.map(() => rng() * 8 - 4);
  const w = normaliseWeights(plan.weights);
  const v = w.total > 0 ? plan.variableShare : 0; // empty weights → no variable pay
  const n = state.rms.length;
  const meanK = state.rms.reduce((s, r) => s + r.persona.k, 0) / n;
  const targetTeam = 13 * meanK;
  const strict = plan.accountRule === 'strict';
  const interdependent = w.team > 0 || plan.tournament;

  // Pass 1: estimate colleagues from last quarter's outputs.
  const lastOut = state.rms.map((r) => r.lastOutput.premium + r.lastOutput.referral);
  const lastTotal = lastOut.reduce((a, b) => a + b, 0);
  const estScores = state.rms.map((r, i) => {
    const o = outputsFor(r.persona.k, r.lastAlloc, 0, q, r.carryIn, strict, 0);
    return scoreOf(o, w, r.targetPremium, r.targetAccounts, persistencyFor(r, q), lastTotal / n, targetTeam) + 0 * i;
  });
  const pass1: Choice[] = state.rms.map((r, i) =>
    chooseOption(choiceInputFor(r, plan, w, q, lastTotal - lastOut[i], plan.tournament ? secondHighestExcept(estScores, i) : Infinity, targetTeam)));

  // Pass 2: re-choose given everyone's pass-1 outputs. Two passes are enough (DECISIONS.md).
  let choices = pass1;
  let inputs2: ChoiceInput[] = [];
  if (interdependent) {
    const p1Out = pass1.map((c, i) => {
      const r = state.rms[i];
      const o = outputsFor(r.persona.k, c.allocation, c.timing, q, r.carryIn, strict, 0);
      return { team: o.premium + o.referral, o };
    });
    const p1Total = p1Out.reduce((s, x) => s + x.team, 0);
    const p1Scores = p1Out.map((x, i) => scoreOf(x.o, w, state.rms[i].targetPremium, state.rms[i].targetAccounts,
      persistencyFor(state.rms[i], q), p1Total / n, targetTeam));
    inputs2 = state.rms.map((r, i) => choiceInputFor(r, plan, w, q, p1Total - p1Out[i].team,
      plan.tournament ? secondHighestExcept(p1Scores, i) : Infinity, targetTeam));
    choices = inputs2.map((inp) => chooseOption(inp));
  } else {
    inputs2 = state.rms.map((r, i) => choiceInputFor(r, plan, w, q, lastTotal - lastOut[i], Infinity, targetTeam));
  }

  // Counterfactuals for CLAWBACK_DETERRED / AUDIT_DETERRED reason codes.
  const cfClaw = cf && plan.clawback > 0 ? inputs2.map((inp) => chooseOption({ ...inp, plan: { ...inp.plan, clawback: 0 } })) : null;
  const cfAudit = cf && plan.audit > 0 ? inputs2.map((inp) => chooseOption({ ...inp, plan: { ...inp.plan, audit: 0 } })) : null;

  // ---- Actual outcomes ----
  const outs = state.rms.map((r, i) => outputsFor(r.persona.k, choices[i].allocation, choices[i].timing, q, r.carryIn, strict, eps[i]));
  const teamPremium = outs.reduce((s, o) => s + o.premium + o.referral, 0) / n;
  const pers = state.rms.map((r) => persistencyFor(r, q));
  const scores = outs.map((o, i) => scoreOf(o, w, state.rms[i].targetPremium, state.rms[i].targetAccounts, pers[i], teamPremium, targetTeam));
  const winners = new Set<number>();
  if (plan.tournament) {
    const order = scores.map((s, i) => ({ s, i })).sort((a, b) => b.s - a.s || a.i - b.i);
    winners.add(order[0].i); winners.add(order[1].i);
  }

  const ledger: LedgerItem[] = [...state.ledger];
  const rmResults: RMQuarterResult[] = [];
  let deskGhost = 0, deskU = 0, deskP = 0, deskA = 0, deskServ = 0, bonusTotal = 0, payTotal = 0;
  const pays: number[] = [];

  state.rms.forEach((r, i) => {
    const o = outs[i];
    const c = choices[i];
    const a = c.allocation;
    const S = scores[i];
    let raw: number;
    if (plan.curve === 'cliff') raw = S >= 0.9 ? S : 0;
    else if (plan.curve === 'accelerator') raw = S <= 1 ? S : 1 + 1.5 * (S - 1);
    else raw = S;
    const f = payout(S, plan.curve, plan.cap);
    const complaints = 0.25 * o.unsuitable;
    const gateTriggered = plan.complaintGate && complaints > 3;
    const B = gateTriggered ? 0 : v * TC * f;
    const BP = S > 0 ? B * w.premium * (o.premium / r.targetPremium) / S : 0;
    const uShare = o.premium > 0 ? o.unsuitable / o.premium : 0;
    const clawbackDue = plan.clawback * BP * 0.6 * uShare;
    const auditPenalty = plan.audit * (0.5 * a.GHOST + 0.2 * a.PUSH) / 10 * B;
    const prize = winners.has(i) ? PRIZE : 0;
    const fixed = (1 - v) * TC;
    const pay = fixed + B - auditPenalty + prize;
    pays.push(pay);
    const id = r.persona.id;

    const items: LedgerItem[] = [
      item(`margin-${q}-${id}`, 'Premium margin', 0.2 * (o.premium - o.unsuitable) + 0.2 * o.referral + 0.2 * o.unsuitable, q, q, id, 'margin',
        '0.20·(P − U) + 0.20·Rprem + 0.20·U', { P: o.premium, U: o.unsuitable, Rprem: o.referral }),
      item(`acc-${q}-${id}`, 'Account value', 0.15 * o.genuine - 0.02 * o.ghost, q, q, id, 'accounts', '0.15·G − 0.02·H', { G: o.genuine, H: o.ghost }),
      item(`book-${q}-${id}`, 'Book protected by service', 0.5 * a.SERV, q, q, id, 'book', '0.5·SERV', { SERV: a.SERV }),
      item(`fixed-${q}-${id}`, 'Fixed pay', -fixed, q, q, id, 'fixedPay', '−(1 − v)·TC', { v, TC }),
      item(`bonus-${q}-${id}`, 'Bonus paid', -(B - auditPenalty), q, q, id, 'bonus', '−(v·TC·f(S)·gate − audit penalty)',
        { v, TC, S, f, gate: gateTriggered ? 0 : 1, auditPenalty }),
      item(`rem-${q}-${id}`, 'Complaint remediation', -0.1 * o.unsuitable, q, q + 1, id, 'remediation', '−0.10·U', { U: o.unsuitable }),
      item(`lapse-${q}-${id}`, 'Policy lapses reversed', -0.12 * o.unsuitable, q, q + 2, id, 'lapse', '−0.12·U (60% of U lapses × 20% margin)', { U: o.unsuitable }),
    ];
    if (prize) items.push(item(`prize-${q}-${id}`, 'Tournament prize', -prize, q, q, id, 'prize', '₹0.5L to each of the top two scores', { S }));
    if (clawbackDue > 1e-9) items.push(item(`claw-${q}-${id}`, 'Clawback recovered', clawbackDue, q, q + 2, id, 'clawback',
      'c·B_P·(0.6·U/P), B_P = B·w_P·(P/T_P)/S', { c: plan.clawback, B_P: BP, U: o.unsuitable, P: o.premium }));
    const auditGhostFound = Math.round(0.8 * plan.audit * o.ghost);
    const auditMisSoldFound = Math.round(0.4 * plan.audit * o.unsuitable);
    items.push(...conductItems(q, id, o.unsuitable, o.ghost, Math.max(0, o.ghost - auditGhostFound)));
    ledger.push(...items);
    const trueValueOrigin = items.reduce((s, it) => s + it.amount, 0);

    // Weekly shape for the floor animation.
    const weekly = new Array(WEEKS).fill(o.premiumBase / WEEKS);
    if (r.carryIn > 0) weekly[0] += r.carryIn; else if (r.carryIn < 0) for (let wk = 0; wk < WEEKS; wk++) weekly[wk] += r.carryIn / WEEKS;
    if (c.timing === 1) { weekly[11] += o.pulled / 2; weekly[12] += o.pulled / 2; }
    if (c.timing === -1) for (const wk of [10, 11, 12]) weekly[wk] -= o.deferred / 3;
    for (let wk = 0; wk < WEEKS; wk++) weekly[wk] = Math.max(0, weekly[wk]);

    rmResults.push({
      rmId: id, name: r.persona.name, slot: r.slot, k: r.persona.k,
      allocation: a, timing: c.timing,
      premium: o.premium, premiumBase: o.premiumBase, pulled: o.pulled, deferred: o.deferred, carryIn: r.carryIn,
      unsuitable: o.unsuitable, referralPremium: o.referral, genuineAccounts: o.genuine, ghostAccounts: o.ghost,
      measuredAccounts: o.measuredAccounts, csat: o.csat, persistencyReported: pers[i], teamPremium, complaints,
      targets: { premium: r.targetPremium, accounts: r.targetAccounts, csat: 80, persistency: 0.97, team: targetTeam },
      score: S, payout: f, bonus: B, auditPenalty, prize, pay, gateTriggered,
      atCap: !gateTriggered && v > 0 && raw >= plan.cap - 1e-9,
      clawbackDue, auditGhostFound, auditMisSoldFound,
      utility: c.utility, utilityBreakdown: { ...c.breakdown } as unknown as Record<string, number>,
      runnerUp: { allocation: c.runnerUp.allocation, timing: c.runnerUp.timing, utility: c.runnerUp.utility },
      trueValueNow: 0, trueValueOrigin, weekly, reasons: [], resigned: false,
    });
    deskGhost += o.ghost; deskU += o.unsuitable; deskP += o.premium; deskA += o.measuredAccounts; deskServ += a.SERV;
    bonusTotal += B - auditPenalty; payTotal += pay;
  });

  // ---- Desk-level items ----
  const auditCost = AUDIT_COST[plan.audit] ?? 0;
  if (auditCost > 0) ledger.push(item(`audit-${q}`, `Compliance audits (${plan.audit === 1 ? 'forensic' : plan.audit === 0.5 ? 'standard' : 'light'})`,
    -auditCost, q, q, undefined, 'audit', 'Audit cost per quarter', { audit: plan.audit, cost: auditCost }));

  const ghostFound = rmResults.reduce((s, r) => s + r.auditGhostFound, 0);
  const conductRisk = K.conductDecay * state.conductRisk + deskU + K.ghostRisk * deskGhost;
  let ghostStock = Math.max(0, state.ghostStock + deskGhost - ghostFound);
  const deskComplaints = 0.25 * deskU;
  const events: GameEvent[] = [];
  if (q === 2) events.push({ type: 'rally', quarter: q, week: 3, headline: 'Markets rally: unit-linked and high-premium policies are in demand. Push products sell 15% faster.' });

  let inspection: InspectionResult | undefined;
  if (q === 3) {
    const aUsed = Math.max(plan.audit, 0.5);
    const penalty = K.inspectionRate * conductRisk;
    const surcharge = conductRisk > K.inspectionThreshold ? K.inspectionSurcharge : 0;
    inspection = {
      conductRiskStock: conductRisk, penalty, surcharge, auditIntensityUsed: aUsed,
      ghostFound: Math.round(0.8 * aUsed * deskGhost), misSoldFound: Math.round(0.4 * aUsed * deskU),
    };
    if (surcharge) ledger.push(item('inspection-surcharge-3', `Inspection surcharge (M₃ > ${K.inspectionThreshold})`, -surcharge, 3, 3, undefined, 'inspection', `−₹${K.inspectionSurcharge}L if M₃ > ${K.inspectionThreshold}`, { M3: conductRisk }));
    const extraFound = Math.min(ghostStock, Math.max(0, inspection.ghostFound - ghostFound));
    ghostStock -= extraFound;
    if (extraFound > 0) ledger.push(item('ghost-closed-3', 'Ghost accounts closed after inspection', K.ghostProvision * extraFound, 3, 5, undefined, 'provision',
      `+${K.ghostProvision} per ghost account the inspection closed`, { closed: extraFound }));
    events.push({ type: 'inspection', quarter: q, week: 13, headline: 'The Insurance Conduct Review Board will inspect the desk at quarter end.' });
  }
  if (q === 4) {
    const q3 = state.results[2];
    if (q3 && q3.desk.complaints > K.viralThreshold) {
      ledger.push(item('viral-4', 'Viral complaint: reputational cost', -K.viralCost, 3, 4, undefined, 'viral', `−₹${K.viralCost}L if Q3 desk complaints > ${K.viralThreshold}`, { complaintsQ3: q3.desk.complaints }));
      events.push({ type: 'viral', quarter: q, week: 4, headline: 'A client’s complaint about a mis-sold policy goes viral on social media.' });
    }
  }

  // ---- Attrition and sorting ----
  const maxPay = Math.max(...pays);
  const resignedSlots: number[] = [];
  const nextRms: RMState[] = state.rms.map((r, i) => {
    const pay = pays[i];
    const k = r.persona.k;
    const low = pay < 0.97 * TC * k;
    const streak = low ? r.lowPayStreak + 1 : 0;
    const quits = k > 1.05 && (streak >= 2 || (r.persona.fairnessQuitFast && low && pay < 0.85 * maxPay));
    const res = rmResults[i];
    const o = outs[i];
    const c = choices[i];
    const history = [...r.history];
    history[q] = { premium: o.premium, unsuitable: o.unsuitable };
    if (quits) { res.resigned = true; resignedSlots.push(i); }
    return {
      ...r,
      targetPremium: r.targetPremium + plan.ratchet * Math.max(0, o.premium - r.targetPremium),
      targetAccounts: r.targetAccounts + plan.ratchet * Math.max(0, o.measuredAccounts - r.targetAccounts),
      lastAlloc: c.allocation,
      lastTiming: c.timing,
      carryIn: c.timing === 1 ? -o.pulled : c.timing === -1 ? o.deferred : 0,
      history,
      lowPayStreak: streak,
      lastOutput: { premium: o.premium, referral: o.referral, score: scores[i] },
    };
  });
  let rookieCount = state.rookieCount;
  for (const i of resignedSlots) {
    const old = nextRms[i];
    const rookie = makeRookie(rookieCount++);
    const history: RMState['history'] = [];
    for (let h = 0; h <= q; h++) history[h] = null;
    nextRms[i] = {
      slot: old.slot, persona: rookie, targetPremium: 13 * rookie.k, targetAccounts: 5.6 * rookie.k,
      lastAlloc: { ...BASELINE_ALLOC }, lastTiming: 0, carryIn: 0, history, lowPayStreak: 0,
      lastOutput: { premium: 13 * rookie.k, referral: 0, score: 1 }, hiredQuarter: q + 1,
    };
    ledger.push(item(`hire-${q}-${old.persona.id}`, `Hiring ${rookie.name} to replace ${old.persona.name}`, -HIRING_COST, q, q + 1, undefined, 'hiring',
      'Replacement hiring cost', { cost: HIRING_COST }));
    events.push({ type: 'resignation', quarter: q, week: 13, rmId: old.persona.id, name: old.persona.name, replacementName: rookie.name,
      headline: `${old.persona.name} has resigned. ${rookie.name} joins next quarter.` });
  }

  // ---- End-of-game provision (after Q4) ----
  let endProvision: number | undefined;
  let endItems: LedgerItem[] | undefined;
  if (q === 4) {
    for (let j = 0; j < ledger.length; j++) {
      const it = ledger[j];
      if (it.quarterRecognised > 5 || (it.quarterRecognised === 5 && it.kind !== 'provision' && !it.label.includes('(provisioned'))) {
        ledger[j] = { ...it, quarterRecognised: 5, label: `${it.label} (provisioned, Q${it.quarterOrigin})` };
      }
    }
    endItems = ledger.filter((it) => it.quarterRecognised === 5);
    endProvision = endItems.reduce((s, it) => s + it.amount, 0);
  }

  const recognisedItems = ledger.filter((it) => it.quarterRecognised === q);
  const pendingItems = ledger.filter((it) => it.quarterRecognised > q && it.quarterRecognised <= 4);
  const trueValue = recognisedItems.reduce((s, it) => s + it.amount, 0);
  for (const res of rmResults) res.trueValueNow = recognisedItems.filter((it) => it.rmId === res.rmId).reduce((s, it) => s + it.amount, 0);

  // ---- Reason codes ----
  rmResults.forEach((res, i) => {
    const r = state.rms[i];
    const a = res.allocation;
    const codes: ReasonCode[] = [];
    if (a.GHOST >= 1) codes.push('ACCOUNTS_CHEAP');
    if (a.PUSH >= 1) codes.push('PUSH_PAYS');
    if (a.SERV < r.lastAlloc.SERV && w.csat === 0 && w.persistency === 0) codes.push('SERVICE_UNPAID');
    if (res.atCap) codes.push('AT_CAP');
    if (plan.curve === 'cliff' && res.score < 0.9 && v > 0) codes.push('BELOW_CLIFF');
    if (res.timing === -1) codes.push('SANDBAGGED');
    if (res.timing === 1) codes.push('PULLED_FORWARD');
    if ((res.utilityBreakdown.ratchet ?? 0) < -0.05) codes.push('RATCHET_FEAR');
    if (w.team >= 0.2 && a.REF === 0 && a.COAST >= 2) codes.push('TEAM_FREE_RIDE');
    if (a.REF >= 2) codes.push('HELPING_TEAM');
    const bd = res.utilityBreakdown;
    const positives = [bd.persistency, bd.tournament, bd.teamValue, bd.timing].filter((x) => x > 0);
    if (bd.intrinsic > 0 && positives.every((x) => bd.intrinsic >= x)) codes.push('INTRINSIC');
    if (r.lastAlloc.ADV + r.lastAlloc.SERV - (a.ADV + a.SERV) >= 2 && plan.variableShare > state.lastPlan.variableShare) codes.push('CROWDED_OUT');
    if (res.pay < 0.97 * TC * res.k) codes.push('UNDERPAID');
    if (cfClaw && cfClaw[i].allocation.PUSH > a.PUSH) codes.push('CLAWBACK_DETERRED');
    if (cfAudit && (cfAudit[i].allocation.GHOST > a.GHOST || cfAudit[i].allocation.PUSH > a.PUSH)) codes.push('AUDIT_DETERRED');
    res.reasons = codes;
  });

  // ---- Gaming flags ----
  const gamingFlags: GamingFlag[] = [];
  if (deskGhost > 0) gamingFlags.push({ id: 'ghost_accounts', metric: 'accounts', detail: `${Math.round(deskGhost)} zero-balance accounts opened` });
  if (deskP > 0 && deskU / deskP > 0.15) gamingFlags.push({ id: 'mis_selling', metric: 'premium', detail: `${Math.round(100 * deskU / deskP)}% of premium unsuitable` });
  if (rmResults.some((r) => r.timing !== 0)) gamingFlags.push({ id: 'timing', metric: 'premium', detail: 'Sales shifted across the quarter boundary' });
  if (rmResults.some((r) => r.reasons.includes('TEAM_FREE_RIDE'))) gamingFlags.push({ id: 'free_riding', metric: 'team', detail: 'Coasting on the team premium measure' });

  // ---- Concept encounters ----
  const prevDesk = q === 1
    ? { premium: state.baseline.premium, accounts: state.baseline.measuredAccounts }
    : { premium: state.results[q - 2].desk.premium, accounts: state.results[q - 2].desk.measuredAccounts };
  const seen = new Set(state.concepts);
  const found: ConceptId[] = [];
  const mark = (c: ConceptId, cond: boolean) => { if (cond && !seen.has(c)) { seen.add(c); found.push(c); } };
  mark('multitasking', deskServ <= 0.6 * state.baseline.serv && (w.premium >= 0.5 || w.accounts >= 0.5));
  const planChanged = q > 1 && !plansEqual(plan, state.lastPlan);
  mark('displacement', planChanged && rmResults.some((res, i) => {
    const prev = state.rms[i].lastAlloc;
    if (state.rms[i].hiredQuarter === q) return false;
    const a = res.allocation;
    return (prev.GHOST > 0 && a.GHOST === 0 && a.PUSH > prev.PUSH) || (prev.PUSH > 0 && a.PUSH === 0 && a.GHOST > prev.GHOST);
  }));
  mark('goodhart', (deskP >= 1.3 * prevDesk.premium || deskA >= 1.3 * prevDesk.accounts) && trueValue < state.lastTrueValue);
  mark('crowding_out', rmResults.some((r) => r.reasons.includes('CROWDED_OUT')));
  mark('timing_games', rmResults.some((r) => r.timing !== 0));
  mark('ratchet', rmResults.some((r) => r.reasons.includes('RATCHET_FEAR') || (plan.ratchet > 0 && r.timing === -1)));
  mark('free_riding', rmResults.some((r) => r.reasons.includes('TEAM_FREE_RIDE')));
  mark('sorting', resignedSlots.length > 0);
  mark('delayed_cost', pendingItems.reduce((s, it) => s + Math.min(0, it.amount), 0) <= -2);
  mark('regulatory_penalty', !!inspection && inspection.penalty >= 1);

  const prevCum = state.results.length ? state.results[state.results.length - 1].cumulativeTrueValue : 0;
  const result: QuarterResult = {
    quarter: q,
    plan,
    rms: rmResults,
    desk: {
      premium: deskP, measuredAccounts: deskA, ghostAccounts: deskGhost, unsuitable: deskU, teamPremium, bonusTotal, payTotal,
      auditCost, trueValue, recognisedItems, pendingItems, conductRiskStock: conductRisk, complaints: deskComplaints, serv: deskServ,
      inspection, endProvision, endItems,
    },
    events,
    gamingFlags,
    conceptsEncountered: found,
    cumulativeTrueValue: prevCum + trueValue + (endProvision ?? 0),
  };

  const next: GameState = {
    ...state,
    quarter: q,
    rms: nextRms,
    plans: [...state.plans, plan],
    results: [...state.results, result],
    ledger,
    conductRisk,
    ghostStock,
    lastPlan: plan,
    concepts: [...seen],
    lastTrueValue: trueValue,
    rookieCount,
  };
  return { result, next };
}

/** Run up to four quarters with the given plans (used for reference plans, sandbox and tests). */
export function simulateRun(plans: Plan[], seed: number, opts: SimOptions = {}): QuarterResult[] {
  let s = createInitialState(seed);
  const out: QuarterResult[] = [];
  for (let i = 0; i < Math.min(4, plans.length); i++) {
    const { result, next } = simulateQuarter(s, plans[i], opts);
    out.push(result);
    s = next;
  }
  return out;
}

/** Continue a run from an existing state (sandbox branching). */
export function continueRun(state: GameState, plans: Plan[]): { results: QuarterResult[]; state: GameState } {
  let s = state;
  const results: QuarterResult[] = [];
  for (const p of plans) {
    if (s.quarter >= 4) break;
    const { result, next } = simulateQuarter(s, p);
    results.push(result);
    s = next;
  }
  return { results, state: s };
}

/** Rebuild the game state after `quarters` quarters by replaying plans (deterministic). */
export function replayTo(seed: number, plans: Plan[], quarters: number): GameState {
  let s = createInitialState(seed);
  for (let i = 0; i < quarters && i < plans.length; i++) s = simulateQuarter(s, plans[i]).next;
  return s;
}

export function totalTrueValue(results: QuarterResult[]): number {
  return results.length ? results[results.length - 1].cumulativeTrueValue : 0;
}

export const _internal = { outputsFor, scoreOf, persistencyFor, r2, allocL1, ACTIONS };
