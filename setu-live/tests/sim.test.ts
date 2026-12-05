import { describe, it, expect } from 'vitest';
import { buildDistrict } from '../src/sim/district';
import { generateAccounts, generateNatural, inoperativeShare, HEALTHY } from '../src/sim/accounts';
import { ASSUMPTIONS, CAUSE_INDEX } from '../src/sim/assumptions';

const N = 60000;
const d = buildDistrict(159);
const acc = generateAccounts(159, N, d, { someoneElse: false });
const w = generateNatural(acc);

describe('synthetic world', () => {
  it('builds 120 villages, 4 blocks, 40 agents, 30 SHGs', () => {
    expect(d.villages.length).toBe(120);
    expect(d.blocks.length).toBe(4);
    expect(d.agents.length).toBe(40);
    expect(d.shgs.length).toBe(30);
  });

  it('is deterministic by seed', () => {
    const d2 = buildDistrict(159);
    const a2 = generateAccounts(159, 5000, d2, { someoneElse: false });
    const w2 = generateNatural(a2);
    const a3 = generateAccounts(159, 5000, buildDistrict(159), { someoneElse: false });
    const w3 = generateNatural(a3);
    expect(Array.from(a2.cause)).toEqual(Array.from(a3.cause));
    expect(Array.from(w2.self.slice(0, 5000))).toEqual(Array.from(w3.self.slice(0, 5000)));
    expect(d2.villages[17].x).toBe(d.villages[17].x);
    const other = generateAccounts(160, 5000, buildDistrict(160), { someoneElse: false });
    expect(Array.from(other.cause.slice(0, 200))).not.toEqual(Array.from(a2.cause.slice(0, 200)));
  });

  it('lands the inoperative share at month 24 between 24% and 28%', () => {
    const s = inoperativeShare(acc, w, 24);
    console.log('inoperative share at month 24', s, 'month 1', inoperativeShare(acc, w, 1));
    expect(s).toBeGreaterThan(0.24);
    expect(s).toBeLessThan(0.28);
  });

  it('matches the assumed cause mix within 2 pp', () => {
    const mix = ASSUMPTIONS.causeMix.value;
    const count = (c: number) => acc.cause.reduce((s, x) => s + (x === c ? 1 : 0), 0) / N;
    for (const k of ['fingerprint', 'no-phone', 'moved', 'scheme-ended', 'doesnt-need'] as const) {
      expect(Math.abs(count(CAUSE_INDEX[k]) - mix[k])).toBeLessThan(0.02);
    }
    // healthy share includes accounts later turned quiet by a vanished agent
    expect(Math.abs(count(HEALTHY) + count(CAUSE_INDEX['agent-gone']) - mix.healthy)).toBeLessThan(0.02);
  });
});
