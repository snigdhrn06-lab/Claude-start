import { describe, it, expect } from 'vitest';
import { buildDistrict } from '../src/sim/district';
import { generateAccounts, inUse } from '../src/sim/accounts';
import { hrand } from '../src/sim/hash';
import { privacyGate } from '../src/sim/pipeline';
import { buildAll } from '../src/sim/world';

describe('privacy gate', () => {
  const d = buildDistrict(159);
  const acc = generateAccounts(159, 10000, d, { someoneElse: false });
  const band = new Uint8Array(acc.n), cause = new Int8Array(acc.n);
  for (let i = 0; i < acc.n; i++) { band[i] = hrand(1, i, 0, 1) < 0.15 ? 2 : 0; cause[i] = Math.floor(hrand(1, i, 0, 2) * 6); }
  for (const k of [5, 10, 20]) {
    it(`no released village × cause cell is smaller than k = ${k}`, () => {
      const p = privacyGate(acc, d, 159, 25, { risk: new Float32Array(acc.n), band, counts: [0, 0, 0] }, { cause, byCause: [] }, k);
      const released = new Map<string, number>();
      const all = new Map<string, number>();
      p.flagged.forEach((i, j) => {
        const key = `${acc.village[i]}|${cause[i]}`;
        all.set(key, (all.get(key) ?? 0) + 1);
        if (p.released[j]) released.set(key, (released.get(key) ?? 0) + 1);
      });
      for (const [key, c] of released) {
        expect(c).toBeGreaterThanOrEqual(k);
        expect(c).toBe(all.get(key)); // a cell leaves whole or not at all
      }
      let sup = 0;
      for (const [key, c] of all) if (!released.has(key)) { expect(c).toBeLessThan(k); sup += c; }
      expect(sup).toBe(p.suppressedAccounts);
      expect(p.releasedCount).toBe(p.flagged.length - p.suppressedAccounts);
    });
  }
});

describe('payout', () => {
  const b = buildAll({ seed: 159, scale: 10000, someoneElse: false }, () => {});
  const st = b.setu.state;
  it('pays ₹100 only once the account is in use (3 of 6 months of her own transactions)', () => {
    expect(b.setu.ledger.length).toBeGreaterThan(0);
    for (const e of b.setu.ledger) {
      expect(e.amount).toBe(100);
      expect(inUse(st.w, e.i, e.month)).toBe(true);
      let c = 0;
      for (let m = e.month - 5; m <= e.month; m++) if (st.w.self[e.i * 42 + m - 1] > 0) c++;
      expect(c).toBeGreaterThanOrEqual(3);
    }
  });
  it('pays each account at most once and only for accounts Setu served', () => {
    const seen = new Set<number>();
    for (const e of b.setu.ledger) {
      expect(seen.has(e.i)).toBe(false);
      seen.add(e.i);
      expect(st.servedBy[e.i]).toBeGreaterThanOrEqual(0);
    }
  });
  it('holds payouts of flagged agents', () => {
    for (const e of b.setu.ledger) if (e.status === 'held') expect(st.flaggedAgents.has(e.agent)).toBe(true);
  });
});
