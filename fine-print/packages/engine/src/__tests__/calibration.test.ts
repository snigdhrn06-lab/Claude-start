// The seven calibration targets of Section 5, on the default seed. Never weaken these:
// tune constants in src/engine/constants.ts and record the change in DECISIONS.md.
import { describe, expect, it } from 'vitest';
import { createInitialState, simulateRun, totalTrueValue } from '../simulate.js';
import { REFERENCE_PLANS, ZERO_VARIABLE_PLAN } from '../reference.js';
import { DEFAULT_PLAN, sanitisePlan } from '../plan.js';
import { DEFAULT_SEED } from '../rng.js';
import type { Plan, QuarterResult } from '../types.js';

const SQ = REFERENCE_PLANS.statusQuo;
const TH = REFERENCE_PLANS.theoryInformed;
const run = (p: Plan | Plan[], seed = DEFAULT_SEED) => simulateRun(Array.isArray(p) ? p : [p, p, p, p], seed);
const avgPremium = (r: QuarterResult[]) => r.reduce((s, q) => s + q.desk.premium, 0) / r.length;
const maxTimers = (r: QuarterResult[]) => Math.max(...r.map((q) => q.rms.filter((x) => x.timing !== 0).length));

const sq = run(SQ);
const th = run(TH);
const sqV = totalTrueValue(sq);
const thV = totalTrueValue(th);

describe('calibration targets (default seed 20261215)', () => {
  it('reports the reference values', () => {
    console.log(`status quo ${sqV.toFixed(2)} | theory-informed ${thV.toFixed(2)} | quarters SQ [${sq.map((q) => q.desk.trueValue.toFixed(2)).join(', ')}] TH [${th.map((q) => q.desk.trueValue.toFixed(2)).join(', ')}]`);
    expect(thV).toBeGreaterThan(0);
  });

  it('1. status quo: measured premium ≥ 1.5× baseline and true value < 40% of theory-informed', () => {
    expect(avgPremium(sq)).toBeGreaterThanOrEqual(1.5 * createInitialState(DEFAULT_SEED).baseline.premium);
    expect(sqV).toBeLessThan(0.4 * thV);
  });

  it('2. status quo + strict account rule only: premium higher AND true value lower (whack-a-mole)', () => {
    const st = run(sanitisePlan({ ...SQ, accountRule: 'strict' }));
    expect(avgPremium(st)).toBeGreaterThan(avgPremium(sq));
    expect(totalTrueValue(st)).toBeLessThan(sqV);
  });

  it('3. theory-informed beats status quo by at least 3×', () => {
    expect(thV).toBeGreaterThanOrEqual(3 * sqV);
    // Sign-robust form of "3×": the gap is at least twice the status quo's magnitude (TH − SQ ≥ 2·|SQ|).
    expect(thV - sqV).toBeGreaterThanOrEqual(2 * Math.abs(sqV));
  });

  it('4. zero variable pay: an RM with k > 1.05 resigns by end of Q3, and true value stays below theory-informed', () => {
    const z = run(ZERO_VARIABLE_PLAN);
    const resigned = z.slice(0, 3).flatMap((q) => q.rms.filter((r) => r.resigned && r.k > 1.05));
    expect(resigned.length).toBeGreaterThanOrEqual(1);
    expect(totalTrueValue(z)).toBeLessThan(thV);
  });

  it('5a. a ratchet ≥ 0.5 makes at least two RMs shift timing in some quarter', () => {
    for (const r of [0.5, 1] as const) {
      expect(maxTimers(run(sanitisePlan({ ...SQ, ratchet: r })))).toBeGreaterThanOrEqual(2);
      expect(maxTimers(run(sanitisePlan({ ...DEFAULT_PLAN, ratchet: r, variableShare: 0.5 })))).toBeGreaterThanOrEqual(2);
    }
  });

  it('5b. linear pay, no cap, no ratchet: nobody shifts timing', () => {
    for (const base of [SQ, TH, DEFAULT_PLAN]) {
      for (const v of [0.2, 0.4, 0.6]) {
        const r = run(sanitisePlan({ ...base, curve: 'linear', cap: 3, ratchet: 0, variableShare: v }));
        expect(maxTimers(r)).toBe(0);
      }
    }
  });

  it('7. across 50 seeds, theory-informed true value varies by less than ±10%', () => {
    const vals = Array.from({ length: 50 }, (_, i) => totalTrueValue(run(TH, 1000 + i * 37)));
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    for (const v of vals) expect(Math.abs(v - mean) / Math.abs(mean)).toBeLessThan(0.1);
  });
});
