import { it } from 'vitest';
import { buildDistrict } from '../src/sim/district';
import { generateAccounts, generateNatural } from '../src/sim/accounts';
import { prepare, trainTier, TESTS } from '../src/sim/model';
it('probe', () => {
  const t0 = Date.now();
  const d = buildDistrict(159);
  const acc = generateAccounts(159, 60000, d, { someoneElse: false });
  const w = generateNatural(acc);
  const t1 = Date.now();
  const prep = prepare(acc, w, d);
  const t2 = Date.now();
  console.log('gen', t1 - t0, 'prep', t2 - t1);
  for (const tier of [1, 2, 3] as const) {
    const ts = Date.now();
    const m = trainTier(acc, prep, 159, tier);
    const r = m.result;
    console.log('tier', tier, Date.now() - ts, 'ms', TESTS.map((t) => `${t.name}=${t.value(r)} ${t.pass(r) ? 'PASS' : 'FAIL'}`).join(' | '), 'thr', r.threshold, 'labels', r.nLabels);
    console.log(r.importances.slice(0, 6).map((x) => x.key + ':' + x.gain.toFixed(2)).join(' '));
    console.log(JSON.stringify(r.causeConfusion));
  }
});
