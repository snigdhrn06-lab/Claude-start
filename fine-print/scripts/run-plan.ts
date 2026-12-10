// CLI: prints a 4-quarter run for a plan JSON.
//   npm run run-plan -- [plan.json | statusQuo | theory | zero] [--seed 123] [--q2 '{"accountRule":"strict"}']
import { readFileSync } from 'node:fs';
import { REFERENCE_PLANS, ZERO_VARIABLE_PLAN, sanitisePlan, simulateRun, DEFAULT_SEED, type Plan, ACTIONS } from '../packages/engine/src/index.js';

const args = process.argv.slice(2);
const seedIdx = args.indexOf('--seed');
const seed = seedIdx >= 0 ? Number(args[seedIdx + 1]) : DEFAULT_SEED;
const which = args.find((a) => !a.startsWith('--') && (seedIdx < 0 || a !== args[seedIdx + 1])) ?? 'statusQuo';
let base: Plan;
if (which === 'statusQuo') base = REFERENCE_PLANS.statusQuo;
else if (which === 'theory') base = REFERENCE_PLANS.theoryInformed;
else if (which === 'zero') base = ZERO_VARIABLE_PLAN;
else base = sanitisePlan(JSON.parse(readFileSync(which, 'utf8')));
const plans = [base, base, base, base].map((p, i) => {
  const o = args.indexOf(`--q${i + 1}`);
  return o >= 0 ? sanitisePlan({ ...p, ...JSON.parse(args[o + 1]) }) : p;
});

const t0 = performance.now();
const res = simulateRun(plans, seed);
const ms = performance.now() - t0;
const f = (x: number, d = 1) => x.toFixed(d).padStart(7);
console.log(`Plan: ${which}  seed ${seed}  (${ms.toFixed(0)} ms)`);
for (const r of res) {
  console.log(`\nQ${r.quarter}  premium ${f(r.desk.premium)}  accounts ${f(r.desk.measuredAccounts)}  ghost ${f(r.desk.ghostAccounts)}  U ${f(r.desk.unsuitable)}  bonus ${f(r.desk.bonusTotal, 2)}  TRUE ${f(r.desk.trueValue, 2)}  M ${f(r.desk.conductRiskStock)}  cum ${f(r.cumulativeTrueValue, 2)}`);
  for (const rm of r.rms) {
    const a = ACTIONS.map((k) => `${k}${rm.allocation[k]}`).join(' ');
    console.log(`  ${rm.name.padEnd(16)} ${a.padEnd(40)} τ${String(rm.timing).padStart(2)}  P${f(rm.premium)} A${f(rm.measuredAccounts)} CSAT${f(rm.csat, 0)} S${f(rm.score, 2)} B${f(rm.bonus, 2)} tvOrigin${f(rm.trueValueOrigin, 2)} ${rm.resigned ? 'RESIGNED' : ''} [${rm.reasons.join(',')}]`);
  }
  if (r.desk.inspection) console.log(`  INSPECTION penalty ${r.desk.inspection.penalty.toFixed(2)} + ${r.desk.inspection.surcharge}`);
  if (r.desk.endProvision !== undefined) console.log(`  END PROVISION ${r.desk.endProvision.toFixed(2)}`);
  console.log(`  flags: ${r.gamingFlags.map((g) => g.id).join(', ')}  concepts: ${r.conceptsEncountered.join(', ')}`);
}
console.log(`\nTOTAL TRUE VALUE: ${res[3].cumulativeTrueValue.toFixed(2)}`);
