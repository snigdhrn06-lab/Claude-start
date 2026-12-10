// Random 2,000-plan sweep for exploits: no plan may exceed 1.5× the theory-informed plan.
//   npm run sweep -- [n] [seed]
import { REFERENCE_PLANS, simulateRun, DEFAULT_SEED } from '../packages/engine/src/index.js';
import { randomPlans } from '../packages/engine/src/sweep.js';

const n = Number(process.argv[2] ?? 2000);
const seed = Number(process.argv[3] ?? DEFAULT_SEED);
const th = REFERENCE_PLANS.theoryInformed;
const theory = simulateRun([th, th, th, th], seed)[3].cumulativeTrueValue;
const t0 = performance.now();
const scored = randomPlans(n).map((p) => ({ p, v: simulateRun([p, p, p, p], seed, { counterfactuals: false })[3].cumulativeTrueValue }));
scored.sort((a, b) => b.v - a.v);
console.log(`Swept ${n} plans in ${((performance.now() - t0) / 1000).toFixed(1)} s. Theory-informed: ${theory.toFixed(2)}; limit 1.5× = ${(1.5 * theory).toFixed(2)}`);
console.log(`Best: ${scored[0].v.toFixed(2)} (${(scored[0].v / theory).toFixed(2)}× theory)`);
for (const s of scored.slice(0, 5)) console.log(`  ${s.v.toFixed(2)}  ${JSON.stringify(s.p)}`);
const worst = scored[scored.length - 1];
console.log(`Worst: ${worst.v.toFixed(2)}  ${JSON.stringify(worst.p)}`);
console.log(scored[0].v > 1.5 * theory ? 'FAIL: exploit found' : 'PASS: no exploit');
