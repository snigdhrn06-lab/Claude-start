import { describe, expect, it } from 'vitest';
import { simulateRun, createInitialState, simulateQuarter, replayTo } from '../simulate.js';
import { REFERENCE_PLANS } from '../reference.js';
import { DEFAULT_SEED, mulberry32, quarterRng } from '../rng.js';

const TH = REFERENCE_PLANS.theoryInformed;
const SQ = REFERENCE_PLANS.statusQuo;

describe('determinism', () => {
  it('same seed + same plans ⇒ byte-identical results', () => {
    const a = JSON.stringify(simulateRun([SQ, TH, SQ, TH], DEFAULT_SEED));
    const b = JSON.stringify(simulateRun([SQ, TH, SQ, TH], DEFAULT_SEED));
    expect(a).toBe(b);
  });
  it('replaying from saved state reproduces later quarters', () => {
    const full = simulateRun([SQ, TH, SQ, TH], 99);
    const mid = replayTo(99, [SQ, TH], 2);
    const again = JSON.parse(JSON.stringify(mid)); // through JSON, as localStorage does
    const q3 = simulateQuarter(again, SQ).result;
    expect(JSON.stringify(q3)).toBe(JSON.stringify(full[2]));
  });
  it('per-quarter PRNG streams are independent', () => {
    const r1 = quarterRng(5, 1)(), r2 = quarterRng(5, 2)();
    expect(r1).not.toBe(r2);
    expect(mulberry32(5 + 7919)()).toBe(r1);
  });
  it('a full four-quarter run takes < 400 ms', () => {
    createInitialState(1);
    const t0 = performance.now();
    simulateRun([TH, TH, TH, TH], 1234);
    expect(performance.now() - t0).toBeLessThan(400);
  });
  it('one quarter for six RMs takes < 100 ms (status quo, single pass)', () => {
    const s = createInitialState(1);
    simulateQuarter(s, SQ); // warm-up
    const t0 = performance.now();
    simulateQuarter(s, SQ);
    expect(performance.now() - t0).toBeLessThan(100);
  });
});
