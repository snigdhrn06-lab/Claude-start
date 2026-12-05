import { describe, it, expect } from 'vitest';
import { rocAuc, ece, f2At, fBeta, confusion, powerMde } from '../src/sim/metrics';

describe('metrics on hand-checked examples', () => {
  it('ROC-AUC counts correctly ordered pairs', () => {
    // positives 0.9, 0.4; negatives 0.6, 0.1 → pairs: (0.9>0.6)(0.9>0.1)(0.4<0.6)(0.4>0.1) = 3 of 4
    expect(rocAuc([0.9, 0.4, 0.6, 0.1], [1, 1, 0, 0])).toBeCloseTo(0.75, 10);
    expect(rocAuc([0.9, 0.8, 0.2, 0.1], [1, 1, 0, 0])).toBeCloseTo(1, 10);
    // ties count half
    expect(rocAuc([0.5, 0.5], [1, 0])).toBeCloseTo(0.5, 10);
  });

  it('F2 weighs recall twice', () => {
    // precision 0.5, recall 1 → 5·0.5·1 / (4·0.5 + 1) = 2.5 / 3
    expect(fBeta(0.5, 1, 2)).toBeCloseTo(2.5 / 3, 10);
    // scores ≥ 0.5 flagged: TP 2 (0.9, 0.6), FP 1 (0.7), FN 1 (0.2)
    const c = confusion([0.9, 0.6, 0.7, 0.2, 0.1], [1, 1, 0, 1, 0], 0.5);
    expect([c.tp, c.fp, c.fn]).toEqual([2, 1, 1]);
    const r = f2At([0.9, 0.6, 0.7, 0.2, 0.1], [1, 1, 0, 1, 0], 0.5);
    expect(r.precision).toBeCloseTo(2 / 3, 10);
    expect(r.recall).toBeCloseTo(2 / 3, 10);
    expect(r.f2).toBeCloseTo(2 / 3, 10);
  });

  it('ECE is zero when predictions match outcomes and grows with the gap', () => {
    // 10 accounts at 0.25 with exactly 25% ... use 4 accounts at 0.25, 1 positive
    expect(ece([0.25, 0.25, 0.25, 0.25], [1, 0, 0, 0]).ece).toBeCloseTo(0, 10);
    // all predicted 0.9, none happen → gap 0.9
    expect(ece([0.9, 0.9, 0.9], [0, 0, 0]).ece).toBeCloseTo(0.9, 10);
  });

  it('power: design effect and MDE match the hand formula', () => {
    const r = powerMde({ areas: 240, arms: 3, m: 100, p: 0.2, icc: 0.05 });
    expect(r.deff).toBeCloseTo(1 + 99 * 0.05, 10);
    const nEff = (80 * 100) / r.deff;
    const mde = (1.959964 + 0.841621) * Math.sqrt((2 * 0.2 * 0.8) / nEff);
    expect(r.mde).toBeCloseTo(mde, 4);
    expect(r.mde).toBeGreaterThan(0.04);
    expect(r.mde).toBeLessThan(0.05);
  });
});
