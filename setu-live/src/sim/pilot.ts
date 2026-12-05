// The 3-arm randomised pilot, simulated on the demo district's 40 agent areas.
import { HISTORY_MONTHS, LIVE_MONTHS } from '../config';
import { Accounts, inUse } from './accounts';
import { District } from './district';
import { DN_CODE } from './model';
import { RunOutput } from './pipeline';
import { shuffle, stream } from './prng';

export const ARM_NAMES = ['Normal outreach (comparison)', 'Setu via banking agents', 'Setu via SHGs'] as const;

export function assignArms(seed: number, nAgents: number): Uint8Array {
  const r = stream(seed, 'pilot-arms');
  const ids = shuffle(r, Array.from({ length: nAgents }, (_, i) => i));
  const arms = new Uint8Array(nAgents);
  ids.forEach((a, k) => (arms[a] = k % 3));
  return arms;
}

export interface ArmSeries { mean: number[]; lo: number[]; hi: number[] }
export interface PilotResult {
  arms: number[];
  months: number[];
  series: ArmSeries[];
  areaRates: number[][]; // [agent][month]
  targets: number[]; // per agent
  diff: { arm: number; mean: number; lo: number; hi: number }[];
  verdict: 'Scale' | 'Stop';
}

export function analysePilot(acc: Accounts, d: District, run: RunOutput, arms: Uint8Array, seed: number, resamples = 500): PilotResult {
  const na = d.agents.length;
  const months: number[] = [];
  for (let m = HISTORY_MONTHS; m <= HISTORY_MONTHS + LIVE_MONTHS; m++) months.push(m);
  const tgt = new Array(na).fill(0);
  const use: number[][] = Array.from({ length: na }, () => new Array(months.length).fill(0));
  const st = run.state;
  for (let i = 0; i < acc.n; i++) {
    if (!acc.female[i] || st.bandLive[i] !== 2 || st.causeLive[i] === DN_CODE) continue;
    const a = acc.agent[i];
    tgt[a]++;
    months.forEach((m, k) => { if (inUse(st.w, i, m)) use[a][k]++; });
  }
  const areaRates = use.map((row, a) => row.map((x) => (tgt[a] ? x / tgt[a] : 0)));
  const byArm = [0, 1, 2].map((arm) => Array.from({ length: na }, (_, a) => a).filter((a) => arms[a] === arm && tgt[a] > 0));
  const r = stream(seed, 'bootstrap');
  const pooled = (areas: number[], k: number) => {
    let u = 0, t = 0;
    for (const a of areas) { u += use[a][k]; t += tgt[a]; }
    return t ? u / t : 0;
  };
  const boots: number[][][] = [0, 1, 2].map(() => months.map(() => [] as number[]));
  for (let b = 0; b < resamples; b++) {
    for (let arm = 0; arm < 3; arm++) {
      const src = byArm[arm];
      const sample = src.map(() => src[Math.floor(r() * src.length)]);
      months.forEach((_, k) => boots[arm][k].push(pooled(sample, k)));
    }
  }
  const q = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const series: ArmSeries[] = [0, 1, 2].map((arm) => ({
    mean: months.map((_, k) => pooled(byArm[arm], k)),
    lo: months.map((_, k) => q(boots[arm][k], 0.025)),
    hi: months.map((_, k) => q(boots[arm][k], 0.975)),
  }));
  const last = months.length - 1;
  const diff = [1, 2].map((arm) => {
    const ds = boots[arm][last].map((x, b) => x - boots[0][last][b]);
    return { arm, mean: series[arm].mean[last] - series[0].mean[last], lo: q(ds, 0.025), hi: q(ds, 0.975) };
  });
  const verdict = diff.some((d) => d.lo > 0) ? 'Scale' : 'Stop';
  return { arms: Array.from(arms), months, series, areaRates, targets: tgt, diff, verdict };
}
