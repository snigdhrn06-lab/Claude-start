// Target 6, part 4 of 4: a random sweep of 2,000 plans finds none above 1.5× theory-informed.
// Split across four files so Vitest runs them in parallel worker threads.
import { describe, expect, it } from 'vitest';
import { simulateRun, totalTrueValue } from '../simulate.js';
import { REFERENCE_PLANS } from '../reference.js';
import { randomPlans } from '../sweep.js';
import { DEFAULT_SEED } from '../rng.js';

const TH = REFERENCE_PLANS.theoryInformed;
describe('6. exploit sweep (4/4)', () => {
  it('no random plan exceeds 1.5× the theory-informed plan', () => {
    const limit = 1.5 * totalTrueValue(simulateRun([TH, TH, TH, TH], DEFAULT_SEED));
    const plans = randomPlans(2000).slice((4 - 1) * 500, 4 * 500);
    let best = -Infinity;
    for (const p of plans) best = Math.max(best, totalTrueValue(simulateRun([p, p, p, p], DEFAULT_SEED, { counterfactuals: false })));
    console.log(`sweep 4/4: best ${best.toFixed(2)} vs limit ${limit.toFixed(2)}`);
    expect(best).toBeLessThanOrEqual(limit);
  });
});
