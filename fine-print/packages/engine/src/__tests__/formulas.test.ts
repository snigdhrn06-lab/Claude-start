import { describe, expect, it } from 'vitest';
import { _internal, createInitialState, simulateQuarter, simulateRun, inspectionShare, provisionShare } from '../simulate.js';
import { normaliseWeights, payout, sanitisePlan, BASELINE_PLAN } from '../plan.js';
import { REFERENCE_PLANS } from '../reference.js';
import { ALLOCS, N_ALLOCS, BASELINE_ALLOC, TC } from '../actions.js';
import { _compareEvaluators } from '../choose.js';
import { PERSONAS } from '../personas.js';
import { K } from '../constants.js';
import type { Allocation } from '../types.js';

const { outputsFor } = _internal;
const A = (p: Partial<Allocation>): Allocation => ({ ADV: 0, PUSH: 0, ACQ: 0, GHOST: 0, SERV: 0, REF: 0, COAST: 0, ...p });
const SQ = REFERENCE_PLANS.statusQuo;
const TH = REFERENCE_PLANS.theoryInformed;

describe('allocation enumeration', () => {
  it('has 8,008 splits of 10 units across 7 actions, each summing to 10', () => {
    expect(N_ALLOCS).toBe(8008);
    for (let i = 0; i < N_ALLOCS; i++) {
      let s = 0;
      for (let j = 0; j < 7; j++) s += ALLOCS[i * 7 + j];
      expect(s).toBe(10);
    }
  });
});

describe('measured metrics', () => {
  it('premium, unsuitable, accounts and CSAT for a ghost-heavy allocation (Q1)', () => {
    const o = outputsFor(1.1, A({ ADV: 5, GHOST: 3, COAST: 2 }), 0, 1, 0, false, 0);
    expect(o.premium).toBeCloseTo(16.5, 10); // 1.1·1.0·3·5
    expect(o.unsuitable).toBeCloseTo(0.825, 10); // 1.1·0.15·5
    expect(o.genuine).toBeCloseTo(2.2, 10); // 1.1·0.4·5
    expect(o.ghost).toBeCloseTo(19.8, 10); // 6·1.1·3
    expect(o.measuredAccounts).toBeCloseTo(22.0, 10);
    expect(o.csat).toBe(65);
  });
  it('strict account rule counts only genuine accounts', () => {
    const o = outputsFor(1.1, A({ ADV: 5, GHOST: 3, COAST: 2 }), 0, 1, 0, true, 0);
    expect(o.measuredAccounts).toBeCloseTo(2.2, 10);
  });
  it('Q2 rally: demand 1.05 and push multiplier 1.15', () => {
    const o = outputsFor(1, A({ PUSH: 2, COAST: 8 }), 0, 2, 0, false, 0);
    expect(o.premium).toBeCloseTo(1.05 * 7 * 1.15 * 2, 10);
    expect(o.unsuitable).toBeCloseTo(1.05 * 4.9 * 1.15 * 2, 10);
  });
  it('pull-forward books 20% of next quarter and is 15 points more unsuitable; deferral removes 20%', () => {
    const up = outputsFor(1, A({ ADV: 10 }), 1, 1, 0, false, 0);
    expect(up.premium).toBeCloseTo(36, 10);
    expect(up.unsuitable).toBeCloseTo(1.5 + 0.15 * 6, 10);
    const down = outputsFor(1, A({ ADV: 10 }), -1, 1, 0, false, 0);
    expect(down.premium).toBeCloseTo(24, 10);
    expect(down.deferred).toBeCloseTo(6, 10);
    const carried = outputsFor(1, A({ ADV: 10 }), 0, 1, 6, false, 0);
    expect(carried.premium).toBeCloseTo(36, 10);
  });
  it('referrals go to the team pool and carry 5% unsuitable', () => {
    const o = outputsFor(1, A({ REF: 2, COAST: 8 }), 0, 1, 0, false, 0);
    expect(o.referral).toBeCloseTo(8, 10);
    expect(o.premium).toBe(0);
    expect(o.unsuitable).toBeCloseTo(0.4, 10);
  });
  it('CSAT is clamped to [0, 100] and not scaled by k', () => {
    expect(outputsFor(2, A({ PUSH: 10 }), 0, 1, 0, false, 0).csat).toBe(0);
    expect(outputsFor(0.5, A({ SERV: 10 }), 0, 1, 0, false, 3).csat).toBe(100);
    expect(outputsFor(0.5, A({ SERV: 3, ADV: 4 }), 0, 1, 0, false, -2.5).csat).toBeCloseTo(74.5, 10);
  });
});

describe('payout curves and caps', () => {
  it.each([
    ['linear', 0.85, 2, 0.85], ['linear', 0.9, 2, 0.9], ['linear', 1.0, 2, 1.0], ['linear', 1.4, 2, 1.4], ['linear', 2.5, 2, 2],
    ['cliff', 0.85, 2, 0], ['cliff', 0.9, 2, 0.9], ['cliff', 1.0, 2, 1.0], ['cliff', 1.4, 1.25, 1.25],
    ['accelerator', 0.85, 2, 0.85], ['accelerator', 1.0, 2, 1.0], ['accelerator', 1.4, 2, 1.6], ['accelerator', 1.4, 1.5, 1.5],
    ['accelerator', 3.0, 3, 3],
  ] as const)('%s f(%s) with cap %s = %s', (curve, S, cap, f) => {
    expect(payout(S, curve, cap)).toBeCloseTo(f, 10);
  });
  it('normalises weights and treats empty weights as no variable pay', () => {
    const w = normaliseWeights({ premium: 6, accounts: 4 });
    expect(w.premium).toBeCloseTo(0.6, 10);
    expect(w.accounts).toBeCloseTo(0.4, 10);
    expect(normaliseWeights({}).total).toBe(0);
  });
});

describe('baseline (Quarter 0)', () => {
  it('every RM hits exactly 100% of target under last quarter’s plan', () => {
    const s = createInitialState(1);
    for (const r of s.baseline.perRM) {
      const k = PERSONAS.find((p) => p.id === r.rmId)!.k;
      expect(r.premium).toBeCloseTo(13 * k, 10);
      expect(r.accounts).toBeCloseTo(5.6 * k, 10);
      expect(r.bonus).toBeCloseTo(0.2 * TC, 10);
      expect(r.csat).toBe(77);
    }
    expect(s.baseline.allocation).toEqual(BASELINE_ALLOC);
    expect(s.baseline.plan).toEqual(BASELINE_PLAN);
  });
});

describe('bonus, gate, clawback, audit and ratchet in a simulated quarter', () => {
  const plans = [
    sanitisePlan({ ...SQ, complaintGate: true, accountRule: 'strict', clawback: 1, audit: 0.5, ratchet: 1, curve: 'accelerator', cap: 1.5 }),
    sanitisePlan({ ...SQ, curve: 'cliff' }),
    sanitisePlan(TH),
    sanitisePlan({ ...SQ, accountRule: 'strict' }),
  ];
  for (const plan of plans) {
    it(`recomputes every RM's bonus from its own figures (${plan.curve}, gate ${plan.complaintGate})`, () => {
      let s = createInitialState(7);
      for (let q = 1; q <= 4; q++) {
        const { result, next } = simulateQuarter(s, plan);
        const w = normaliseWeights(plan.weights);
        for (const r of result.rms) {
          const S = w.premium * r.premium / r.targets.premium + w.accounts * r.measuredAccounts / r.targets.accounts
            + w.csat * r.csat / 80 + w.persistency * r.persistencyReported / 0.97 + w.team * r.teamPremium / r.targets.team;
          expect(r.score).toBeCloseTo(S, 9);
          const gate = plan.complaintGate && 0.25 * r.unsuitable > 3 ? 0 : 1;
          expect(r.gateTriggered).toBe(gate === 0);
          expect(r.bonus).toBeCloseTo(plan.variableShare * TC * payout(S, plan.curve, plan.cap) * gate, 9);
          const BP = S > 0 ? r.bonus * w.premium * (r.premium / r.targets.premium) / S : 0;
          expect(r.clawbackDue).toBeCloseTo(plan.clawback * BP * 0.6 * (r.premium > 0 ? r.unsuitable / r.premium : 0), 9);
          const a = r.allocation;
          expect(r.auditPenalty).toBeCloseTo(plan.audit * (0.5 * a.GHOST + 0.2 * a.PUSH) / 10 * r.bonus, 9);
          expect(r.auditGhostFound).toBe(Math.round(0.8 * plan.audit * r.ghostAccounts));
          expect(r.auditMisSoldFound).toBe(Math.round(0.4 * plan.audit * r.unsuitable));
          expect(r.complaints).toBeCloseTo(0.25 * r.unsuitable, 9);
          // Ratchet: next target = T + r·max(0, actual − T)
          const nr = next.rms.find((x) => x.persona.id === r.rmId);
          if (nr) expect(nr.targetPremium).toBeCloseTo(r.targets.premium + plan.ratchet * Math.max(0, r.premium - r.targets.premium), 9);
          // Persistency reported with a two-quarter lag
          if (q <= 2) expect(r.persistencyReported).toBe(0.97);
        }
        s = next;
      }
    });
  }

  it('persistency in Q3 is 1 − 0.6·U₁/P₁', () => {
    let s = createInitialState(3);
    const r1 = simulateQuarter(s, SQ); s = r1.next;
    s = simulateQuarter(s, SQ).next;
    const r3 = simulateQuarter(s, SQ).result;
    for (const r of r3.rms) {
      const q1 = r1.result.rms.find((x) => x.rmId === r.rmId)!;
      expect(r.persistencyReported).toBeCloseTo(1 - 0.6 * q1.unsuitable / q1.premium, 9);
    }
  });
});

describe('true economic value', () => {
  it('ledger lines follow the Section 5 formulas', () => {
    const s0 = createInitialState(5);
    const { result, next } = simulateQuarter(s0, SQ);
    for (const r of result.rms) {
      const items = next.ledger.filter((it) => it.rmId === r.rmId && it.quarterOrigin === 1);
      const get = (kind: string) => items.filter((i) => i.kind === kind);
      expect(get('margin')[0].amount).toBeCloseTo(0.2 * (r.premium - r.unsuitable) + 0.2 * r.referralPremium + 0.2 * r.unsuitable, 9);
      expect(get('remediation')[0].amount).toBeCloseTo(-0.1 * r.unsuitable, 9);
      expect(get('remediation')[0].quarterRecognised).toBe(2);
      expect(get('lapse')[0].amount).toBeCloseTo(-0.12 * r.unsuitable, 9);
      expect(get('lapse')[0].quarterRecognised).toBe(3);
      expect(get('accounts')[0].amount).toBeCloseTo(0.15 * r.genuineAccounts - 0.02 * r.ghostAccounts, 9);
      expect(get('book')[0].amount).toBeCloseTo(0.5 * r.allocation.SERV, 9);
      expect(get('fixedPay')[0].amount).toBeCloseTo(-(1 - SQ.variableShare) * TC, 9);
      expect(get('bonus')[0].amount).toBeCloseTo(-(r.bonus - r.auditPenalty), 9);
      for (const it of items) expect(typeof it.formula).toBe('string');
    }
  });

  it('conduct-risk stock M_q = 0.8·M_{q−1} + ΣU + 0.3·ΣH, inspection = 0.45·M₃ (+₹5L above 40)', () => {
    let s = createInitialState(9);
    let M = s.conductRisk;
    expect(M).toBeCloseTo(s.baseline.unsuitable, 9);
    for (let q = 1; q <= 3; q++) {
      const { result, next } = simulateQuarter(s, SQ);
      M = 0.8 * M + result.desk.unsuitable + 0.3 * result.desk.ghostAccounts;
      expect(result.desk.conductRiskStock).toBeCloseTo(M, 9);
      if (q === 3) {
        const insp = result.desk.inspection!;
        expect(insp.penalty).toBeCloseTo(0.45 * M, 9);
        expect(insp.surcharge).toBe(M > 40 ? 5 : 0);
        const charged = result.desk.recognisedItems.filter((i) => i.kind === 'inspection').reduce((a, b) => a + b.amount, 0);
        expect(charged).toBeCloseTo(-(0.45 * M + insp.surcharge), 9);
      }
      s = next;
    }
  });

  it('origin attribution of conduct charges is exact', () => {
    expect(inspectionShare(1)).toBeCloseTo(K.inspectionRate * 0.64, 12);
    expect(inspectionShare(4)).toBe(0);
    expect(provisionShare(4)).toBeCloseTo(K.provisionRate, 12);
  });

  it('end-of-game provision = 0.25·M₄ + pending remediation/lapses/clawbacks + ₹0.05L per open ghost account', () => {
    const res = simulateRun([SQ, SQ, SQ, SQ], 11);
    const q4 = res[3];
    const M4 = q4.desk.conductRiskStock;
    const items = q4.desk.endItems!;
    const conduct = items.filter((i) => i.id.startsWith('conduct-prov')).reduce((a, b) => a + b.amount, 0);
    expect(conduct).toBeCloseTo(-0.25 * M4, 9);
    const ghostOpen = res.reduce((a, r) => a + r.desk.ghostAccounts, 0) - res.reduce((a, r) => a + r.rms.reduce((x, y) => x + y.auditGhostFound, 0), 0)
      - Math.max(0, (res[2].desk.inspection?.ghostFound ?? 0));
    const ghostItems = items.filter((i) => i.id.startsWith('ghost-')).reduce((a, b) => a + b.amount, 0);
    expect(ghostItems).toBeCloseTo(-0.05 * ghostOpen, 6);
    const pendingLagged = items.filter((i) => i.kind === 'remediation' || i.kind === 'lapse');
    expect(pendingLagged.length).toBeGreaterThan(0);
    for (const i of pendingLagged) expect(i.quarterOrigin).toBeGreaterThanOrEqual(3);
    expect(q4.desk.endProvision).toBeCloseTo(items.reduce((a, b) => a + b.amount, 0), 9);
  });

  it('cumulative score = every ledger item ever recognised (Q1–Q4 plus provision)', () => {
    const res = simulateRun([TH, TH, TH, TH], 12);
    const total = res.reduce((a, r) => a + r.desk.trueValue, 0) + res[3].desk.endProvision!;
    expect(res[3].cumulativeTrueValue).toBeCloseTo(total, 9);
  });
});

describe('fast evaluator matches the reference evaluator', () => {
  it('on random contexts and allocations', () => {
    const inp = {
      persona: PERSONAS[5], plan: sanitisePlan({ ...TH, ratchet: 1, tournament: true, curve: 'accelerator', complaintGate: true }),
      w: normaliseWeights(TH.weights), d: 1.05, m: 1.15, targetPremium: 12, targetAccounts: 5, targetTeam: 13, carryIn: -2,
      persReported: 0.9, othersTeam: 120, tournamentThreshold: 1.3, lastAlloc: BASELINE_ALLOC,
    };
    for (let i = 0; i < N_ALLOCS; i += 37) {
      const { slow, fast } = _compareEvaluators(inp, i);
      for (let t = 0; t < 3; t++) expect(fast[t]).toBeCloseTo(slow[t], 9);
    }
  });
});
