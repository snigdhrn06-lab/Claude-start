import { ALLOCS, N_ACTIONS, N_ALLOCS, TC, allocAt } from './actions.js';
import { payout, type NormalisedWeights } from './plan.js';
import { K } from './constants.js';
import type { Allocation, Persona, Plan, Timing } from './types.js';

/**
 * Everything an RM knows when choosing how to spend the quarter.
 *
 * Forward-looking assumption (also in DECISIONS.md): for every term that depends
 * on the future (persistency pay, clawback, ratchet, and next quarter's payout
 * under a timing shift) the RM assumes next quarter repeats this quarter's
 * allocation and plan. Uncertain future consequences (clawback, persistency,
 * ratchet) are weighted by patience μ. A sale moved across the quarter boundary
 * is weighted at face value (see DECISIONS.md, "timing comparison"), which is
 * what makes shifting pointless under linear pay with no cap and no ratchet.
 */
export interface ChoiceInput {
  persona: Persona;
  plan: Plan;
  w: NormalisedWeights;
  d: number; // demand factor d_q
  m: number; // push multiplier m_q
  targetPremium: number;
  targetAccounts: number;
  targetTeam: number;
  carryIn: number; // signed premium carried into this quarter by last quarter's timing
  persReported: number; // persistency figure reported this quarter (fixed, lagged)
  othersTeam: number; // Σ_{j≠i} (P_j + Rprem_j): the RM's estimate of colleagues' output
  tournamentThreshold: number; // score needed to finish top two (Infinity = can't / off)
  lastAlloc: Allocation;
}

export interface Breakdown {
  bonus: number;
  clawback: number;
  auditPenalty: number;
  persistency: number;
  effort: number;
  gaming: number;
  intrinsic: number;
  idle: number;
  habit: number;
  ratchet: number;
  tournament: number;
  teamValue: number;
  timing: number;
}

export const BREAKDOWN_LABELS: Record<keyof Breakdown, string> = {
  bonus: 'Bonus this quarter',
  clawback: 'Expected clawback (× patience)',
  auditPenalty: 'Expected audit penalty',
  persistency: 'Future persistency pay (× patience)',
  effort: 'Effort cost',
  gaming: 'Moral cost of gaming',
  intrinsic: 'Satisfaction from good work',
  idle: 'Visible idling gets noticed',
  habit: 'Cost of changing routine',
  ratchet: 'Higher target next quarter (× patience)',
  tournament: 'Expected tournament prize',
  teamValue: 'Extra value placed on team result',
  timing: 'Next-quarter payout change from timing',
};

export interface Choice {
  index: number;
  allocation: Allocation;
  timing: Timing;
  utility: number;
  breakdown: Breakdown;
  runnerUp: { index: number; allocation: Allocation; timing: Timing; utility: number; breakdown: Breakdown };
}

const TAUS: Timing[] = [0, -1, 1];
const U3 = new Float64Array(3);
const EPS = 1e-9;

interface Ctx {
  k: number; c: number; g: number; mu: number; lam: number;
  v: number; cap: number; curve: Plan['curve']; strict: boolean; gate: boolean;
  claw: number; audit: number; ratchet: number; tourn: boolean; tw: number; teamW: number;
  wP: number; wA: number; wC: number; wPers: number; wT: number;
  d: number; m: number; TP: number; TA: number; TT: number;
  carryIn: number; pers: number; others: number; thr: number;
  last: Uint8Array;
  idleK: number;
}

function makeCtx(inp: ChoiceInput): Ctx {
  const p = inp.persona;
  const la = inp.lastAlloc;
  return {
    k: p.k, c: p.c, g: p.g, mu: p.mu,
    lam: p.lambda * (1 - p.theta * inp.plan.variableShare),
    v: inp.w.total > 0 ? inp.plan.variableShare : 0,
    cap: inp.plan.cap, curve: inp.plan.curve, strict: inp.plan.accountRule === 'strict', gate: inp.plan.complaintGate,
    claw: inp.plan.clawback, audit: inp.plan.audit, ratchet: inp.plan.ratchet,
    tourn: inp.plan.tournament, tw: p.tournamentWeight, teamW: p.teamWeight,
    wP: inp.w.premium, wA: inp.w.accounts, wC: inp.w.csat, wPers: inp.w.persistency, wT: inp.w.team,
    d: inp.d, m: inp.m, TP: inp.targetPremium, TA: inp.targetAccounts, TT: inp.targetTeam,
    carryIn: inp.carryIn, pers: inp.persReported, others: inp.othersTeam, thr: inp.tournamentThreshold,
    last: Uint8Array.from([la.ADV, la.PUSH, la.ACQ, la.GHOST, la.SERV, la.REF, la.COAST]),
    idleK: 0.12 * (1 + K.auditIdleFactor * inp.plan.audit),
  };
}

/**
 * Utility of allocation row `i` with timing `tau`. Implements Section 5 exactly:
 *
 *   U = B − μ·E[claw] − E[audit] + μ·persistency − c·(10−COAST) − g·(PUSH+GHOST+|τ|)
 *       + λ(1−θv)(ADV+SERV+REF) − 0.12·(1 + 4a)·max(0, COAST−2) − 0.01·|a − a_prev|
 *       − μ·v·TC·r·[w_P·max(0, P/T_P−1) + w_A·max(0, A/T_A−1)]·ratchetFactor + E[prize] (+ team value, + timing payout change)
 */
function evaluate(i: number, tau: number, x: Ctx, out?: Breakdown): number {
  const o = i * N_ACTIONS;
  const adv = ALLOCS[o], push = ALLOCS[o + 1], acq = ALLOCS[o + 2], ghost = ALLOCS[o + 3];
  const serv = ALLOCS[o + 4], ref = ALLOCS[o + 5], coast = ALLOCS[o + 6];

  const Pb = x.k * x.d * (3 * adv + 7 * x.m * push + 0.5 * acq);
  const Ub = x.k * x.d * (0.15 * adv + 4.9 * x.m * push);
  const Rp = 4 * x.k * ref;
  const G = x.k * (0.4 * adv + 2 * acq);
  const H = 6 * x.k * ghost;
  const A = x.strict ? G : G + H;
  let csat = 50 + 3 * adv + 5 * serv - 6 * push; // expected CSAT (ε has mean zero)
  if (csat < 0) csat = 0; else if (csat > 100) csat = 100;

  const shift = tau * 0.2 * Pb; // +: pulled from next quarter, −: deferred into next quarter
  let P = Pb + x.carryIn + shift;
  if (P < 0) P = 0;
  const U = Ub + 0.05 * Rp + (tau === 1 ? 0.15 * shift : 0);
  const TPm = (x.others + P + Rp) / 6;

  const staticS = x.wA * A / x.TA + x.wC * csat / 80 + x.wPers * x.pers / 0.97;
  const S = staticS + x.wP * P / x.TP + x.wT * TPm / x.TT;
  const f = payout(S, x.curve, x.cap);
  const gateOk = !(x.gate && 0.25 * U > 3);
  const B = gateOk ? x.v * TC * f : 0;

  const uShare = P > 0 ? U / P : 0;
  const BP = S > 0 ? B * x.wP * (P / x.TP) / S : 0;
  const claw = x.claw * BP * 0.6 * uShare;
  const auditPen = x.audit * (0.5 * ghost + 0.2 * push) / 10 * B;
  const pers = x.wPers > 0 ? x.v * TC * x.wPers * (1 - 0.6 * uShare) / 0.97 : 0;
  const effort = x.c * (10 - coast);
  const gaming = x.g * (push + ghost + (tau < 0 ? -tau : tau));
  const intrinsic = x.lam * (adv + serv + ref);
  const idle = x.idleK * (coast > 2 ? coast - 2 : 0);
  let l1 = 0;
  for (let j = 0; j < N_ACTIONS; j++) { const dlt = ALLOCS[o + j] - x.last[j]; l1 += dlt < 0 ? -dlt : dlt; }
  const habit = 0.01 * l1;
  // Ratchet fear applies to the metrics whose targets actually ratchet (premium, accounts).
  const exP = P / x.TP - 1, exA = A / x.TA - 1;
  const ratchetExcess = x.wP * (exP > 0 ? exP : 0) + x.wA * (exA > 0 ? exA : 0);
  const ratchet = x.mu * x.v * TC * x.ratchet * ratchetExcess * K.ratchetFactor;
  const tourn = x.tourn ? x.tw * 0.5 * (S > x.thr ? 1 : 0) : 0;
  const teamValue = x.teamW !== 1 ? (x.teamW - 1) * x.v * TC * x.wT * TPm / x.TT : 0;

  // Timing: next quarter assumed to repeat this allocation without this quarter's carry-in.
  let timing = 0;
  if (tau !== 0) {
    const S0 = staticS + x.wP * Pb / x.TP + x.wT * ((x.others + Pb + Rp) / 6) / x.TT;
    const Sn = S0 - (x.wP / x.TP + x.wT / (6 * x.TT)) * shift;
    const gateN = !(x.gate && 0.25 * (Ub + 0.05 * Rp) > 3);
    // Valued net of the same audit penalty share as this quarter's bonus, so timing never "dodges" audit.
    const auditFrac = x.audit * (0.5 * ghost + 0.2 * push) / 10;
    if (gateN) timing = (1 - auditFrac) * x.v * TC * (payout(Sn, x.curve, x.cap) - payout(S0, x.curve, x.cap));
  }

  const u = B - x.mu * claw - auditPen + x.mu * pers - effort - gaming + intrinsic - idle - habit
    - ratchet + tourn + teamValue + timing;

  if (out) {
    out.bonus = B; out.clawback = -x.mu * claw; out.auditPenalty = -auditPen; out.persistency = x.mu * pers;
    out.effort = -effort; out.gaming = -gaming; out.intrinsic = intrinsic; out.idle = -idle; out.habit = -habit;
    out.ratchet = -ratchet; out.tournament = tourn; out.teamValue = teamValue; out.timing = timing;
  }
  return u;
}


/**
 * Hot-path version of `evaluate` for all three timings of one allocation at once.
 * Must stay numerically identical to `evaluate` (enforced by a unit test).
 */
function evaluate3(i: number, x: Ctx, out: Float64Array): void {
  const o = i * N_ACTIONS;
  const adv = ALLOCS[o], push = ALLOCS[o + 1], acq = ALLOCS[o + 2], ghost = ALLOCS[o + 3];
  const serv = ALLOCS[o + 4], ref = ALLOCS[o + 5], coast = ALLOCS[o + 6];
  const Pb = x.k * x.d * (3 * adv + 7 * x.m * push + 0.5 * acq);
  const Ub = x.k * x.d * (0.15 * adv + 4.9 * x.m * push);
  const Rp = 4 * x.k * ref;
  const G = x.k * (0.4 * adv + 2 * acq);
  const H = 6 * x.k * ghost;
  const A = x.strict ? G : G + H;
  let csat = 50 + 3 * adv + 5 * serv - 6 * push;
  if (csat < 0) csat = 0; else if (csat > 100) csat = 100;
  const staticS = x.wA * A / x.TA + x.wC * csat / 80 + x.wPers * x.pers / 0.97;
  let l1 = 0;
  for (let j = 0; j < N_ACTIONS; j++) { const dlt = ALLOCS[o + j] - x.last[j]; l1 += dlt < 0 ? -dlt : dlt; }
  const common = -x.c * (10 - coast) + x.lam * (adv + serv + ref) - x.idleK * (coast > 2 ? coast - 2 : 0) - 0.01 * l1;
  const gBase = push + ghost;
  const auditFrac = x.audit * (0.5 * ghost + 0.2 * push) / 10;
  const S0 = staticS + x.wP * Pb / x.TP + x.wT * ((x.others + Pb + Rp) / 6) / x.TT;
  const gateN = !(x.gate && 0.25 * (Ub + 0.05 * Rp) > 3);
  const f0 = payout(S0, x.curve, x.cap);
  const vTC = x.v * TC;
  for (let ti = 0; ti < 3; ti++) {
    const tau = ti === 0 ? 0 : ti === 1 ? -1 : 1;
    const shift = tau * 0.2 * Pb;
    let P = Pb + x.carryIn + shift;
    if (P < 0) P = 0;
    const U = Ub + 0.05 * Rp + (tau === 1 ? 0.15 * shift : 0);
    const TPm = (x.others + P + Rp) / 6;
    const S = staticS + x.wP * P / x.TP + x.wT * TPm / x.TT;
    const gateOk = !(x.gate && 0.25 * U > 3);
    const B = gateOk ? vTC * payout(S, x.curve, x.cap) : 0;
    const uShare = P > 0 ? U / P : 0;
    const BP = S > 0 ? B * x.wP * (P / x.TP) / S : 0;
    let u = B - x.mu * x.claw * BP * 0.6 * uShare - auditFrac * B + common - x.g * (gBase + (tau < 0 ? -tau : tau));
    if (x.wPers > 0) u += x.mu * vTC * x.wPers * (1 - 0.6 * uShare) / 0.97;
    if (x.ratchet > 0) {
      const exP = P / x.TP - 1, exA = A / x.TA - 1;
      u -= x.mu * vTC * x.ratchet * (x.wP * (exP > 0 ? exP : 0) + x.wA * (exA > 0 ? exA : 0)) * K.ratchetFactor;
    }
    if (x.tourn && S > x.thr) u += x.tw * 0.5;
    if (x.teamW !== 1) u += (x.teamW - 1) * vTC * x.wT * TPm / x.TT;
    if (tau !== 0 && gateN) {
      const Sn = S0 - (x.wP / x.TP + x.wT / (6 * x.TT)) * shift;
      u += (1 - auditFrac) * vTC * (payout(Sn, x.curve, x.cap) - f0);
    }
    out[ti] = u;
  }
}

function gamingCount(i: number, tau: number): number {
  const o = i * N_ACTIONS;
  return ALLOCS[o + 1] + ALLOCS[o + 3] + (tau < 0 ? -tau : tau);
}

function l1Last(i: number, last: Uint8Array): number {
  const o = i * N_ACTIONS;
  let s = 0;
  for (let j = 0; j < N_ACTIONS; j++) s += Math.abs(ALLOCS[o + j] - last[j]);
  return s;
}

/** True if option (i, t, u) beats (bi, bt, bu): utility, then less gaming, then closer to last quarter, then lexicographic. */
function beats(i: number, t: number, u: number, bi: number, bt: number, bu: number, last: Uint8Array): boolean {
  if (bi < 0) return true;
  if (u > bu + EPS) return true;
  if (u < bu - EPS) return false;
  const gi = gamingCount(i, t), gb = gamingCount(bi, bt);
  if (gi !== gb) return gi < gb;
  const li = l1Last(i, last), lb = l1Last(bi, last);
  if (li !== lb) return li < lb;
  if (i !== bi) return i < bi;
  return TAUS.indexOf(t as Timing) < TAUS.indexOf(bt as Timing);
}

/** Enumerate all 8,008 allocations × 3 timings and return the utility-maximising option. */
export function chooseOption(inp: ChoiceInput): Choice {
  const x = makeCtx(inp);
  let bi = -1, bt = 0, bu = -Infinity; // best
  let si = -1, st = 0, su = -Infinity; // runner-up (a different allocation)
  for (let i = 0; i < N_ALLOCS; i++) {
    // Best timing for this allocation.
    let ai = -1, at = 0, au = -Infinity;
    evaluate3(i, x, U3);
    for (let ti = 0; ti < 3; ti++) {
      const t = TAUS[ti];
      const u = U3[ti];
      if (u < au - EPS) continue;
      if (beats(i, t, u, ai, at, au, x.last)) { ai = i; at = t; au = u; }
    }
    if (au < su - EPS) continue; // cannot beat best or runner-up
    if (beats(ai, at, au, bi, bt, bu, x.last)) {
      si = bi; st = bt; su = bu;
      bi = ai; bt = at; bu = au;
    } else if (beats(ai, at, au, si, st, su, x.last)) {
      si = ai; st = at; su = au;
    }
  }
  const bd = {} as Breakdown;
  evaluate(bi, bt, x, bd);
  const rbd = {} as Breakdown;
  evaluate(si, st, x, rbd);
  return {
    index: bi,
    allocation: allocAt(bi),
    timing: bt as Timing,
    utility: bu,
    breakdown: bd,
    runnerUp: { index: si, allocation: allocAt(si), timing: st as Timing, utility: su, breakdown: rbd },
  };
}

/** Utility breakdown of a specific option (for "why not?" explanations in the UI). */
export function evaluateOption(inp: ChoiceInput, alloc: Allocation, tau: Timing): { utility: number; breakdown: Breakdown } {
  const x = makeCtx(inp);
  let idx = -1;
  for (let i = 0; i < N_ALLOCS; i++) {
    const o = i * N_ACTIONS;
    if (ALLOCS[o] === alloc.ADV && ALLOCS[o + 1] === alloc.PUSH && ALLOCS[o + 2] === alloc.ACQ && ALLOCS[o + 3] === alloc.GHOST
      && ALLOCS[o + 4] === alloc.SERV && ALLOCS[o + 5] === alloc.REF) { idx = i; break; }
  }
  const bd = {} as Breakdown;
  const utility = evaluate(idx, tau, x, bd);
  return { utility, breakdown: bd };
}

/** Test hook: slow and fast evaluators side by side. */
export function _compareEvaluators(inp: ChoiceInput, i: number): { slow: number[]; fast: number[] } {
  const x = makeCtx(inp);
  const f = new Float64Array(3);
  evaluate3(i, x, f);
  return { slow: TAUS.map((t) => evaluate(i, t, x)), fast: Array.from(f) };
}
