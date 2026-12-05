// Features per account per month, from Tier 1 data by default.
import { Accounts, World, M, NEVER } from './accounts';
import { CAUSE_INDEX } from './assumptions';
import { District } from './district';

export type Tier = 1 | 2 | 3;

export const FEATURES = [
  { key: 'monthsSinceSelf', label: 'Months since her last own transaction', tier: 1 },
  { key: 'self3', label: 'Own transactions, last 3 months', tier: 1 },
  { key: 'self6', label: 'Own transactions, last 6 months', tier: 1 },
  { key: 'selfSlope', label: 'Trend in own transactions', tier: 1 },
  { key: 'failRate3', label: 'Fingerprint failure rate, last 3 months', tier: 1 },
  { key: 'failures6', label: 'Authentication failures, last 6 months', tier: 1 },
  { key: 'otp3', label: 'OTP-blocked withdrawals, last 3 months', tier: 1 },
  { key: 'otp6', label: 'OTP-blocked withdrawals, last 6 months', tier: 1 },
  { key: 'logBalance', label: 'Balance level', tier: 1 },
  { key: 'balanceGrowth', label: 'Balance growth, 6 months', tier: 1 },
  { key: 'dbtStreak', label: 'DBT credit streak', tier: 1 },
  { key: 'dbtBreak', label: 'DBT credits stopped', tier: 1 },
  { key: 'monthsSinceCredit', label: 'Months since last credit', tier: 1 },
  { key: 'dbtEver', label: 'Any DBT credit in 12 months', tier: 1 },
  { key: 'agentActivity', label: "Agent's own volume", tier: 1 },
  { key: 'agentQuietShare', label: "Share of agent's accounts going quiet", tier: 1 },
  { key: 'ageBand', label: 'Age band', tier: 1 },
  { key: 'occManual', label: 'Manual labour', tier: 1 },
  { key: 'occFarmer', label: 'Farmer', tier: 1 },
  { key: 'occHome', label: 'Homemaker', tier: 1 },
  { key: 'female', label: 'Woman', tier: 1 },
  { key: 'ownPhone', label: 'Has a phone of her own', tier: 1 },
  { key: 'aadhaarHers', label: 'Aadhaar mobile is hers', tier: 1 },
  { key: 'credits3', label: 'Credits, last 3 months', tier: 1 },
  { key: 'assisted3', label: 'Assisted transactions, last 3 months', tier: 1 },
  { key: 'failures12', label: 'Authentication failures, last 12 months', tier: 1 },
  { key: 'otp12', label: 'OTP-blocked withdrawals, last 12 months', tier: 1 },
  { key: 'dbtSeeded', label: 'DBT-seeded in bank records', tier: 1 },
  { key: 'scholarshipDbt', label: 'Scholarship credits in history', tier: 1 },
  { key: 'mapperElsewhere', label: 'NPCI mapper points to another account', tier: 2 },
  { key: 'schemeExit', label: 'PFMS shows scheme exit', tier: 3 },
] as const;

export const NF = FEATURES.length;
export const TIER_COLS: Record<Tier, number[]> = {
  1: FEATURES.map((f, i) => (f.tier === 1 ? i : -1)).filter((i) => i >= 0),
  2: FEATURES.map((f, i) => (f.tier <= 2 ? i : -1)).filter((i) => i >= 0),
  3: FEATURES.map((_, i) => i),
};

export interface AgentStats { volume: Float32Array; quietShare: Float32Array }

export function agentStats(acc: Accounts, w: World, d: District, month: number): AgentStats {
  const na = d.agents.length;
  const vol = new Float32Array(na);
  const cnt = new Float32Array(na);
  const quiet = new Float32Array(na);
  for (let i = 0; i < acc.n; i++) {
    const a = acc.agent[i];
    const b = i * M;
    let s3 = 0;
    for (let m = Math.max(1, month - 2); m <= month; m++) s3 += w.self[b + m - 1];
    cnt[a]++;
    vol[a] += s3;
    if (s3 === 0) quiet[a]++;
  }
  for (let a = 0; a < na; a++) {
    const gone = d.agents[a].goneMonth !== null && (d.agents[a].goneMonth as number) <= month;
    vol[a] = gone ? 0 : vol[a] / Math.max(1, cnt[a]) / 3;
    quiet[a] = quiet[a] / Math.max(1, cnt[a]);
  }
  return { volume: vol, quietShare: quiet };
}

/** Tier 2: NPCI mapper status. False when a newer account took her DBT. */
export function mapperElsewhere(acc: Accounts, i: number, month: number): number {
  if (acc.dupMapper[i]) return 1;
  return acc.cause[i] === CAUSE_INDEX.moved && acc.onset[i] !== NEVER && acc.onset[i] <= month ? 1 : 0;
}
/** Tier 3: PFMS scheme-exit flag. */
export function schemeExit(acc: Accounts, i: number, month: number): number {
  const h = ((i * 2654435761) >>> 0) % 100;
  if (acc.cause[i] === CAUSE_INDEX['scheme-ended'] && acc.onset[i] <= month) return h < 90 ? 1 : 0;
  return h === 99 ? 1 : 0;
}

/** Feature row for account i at `month` (history up to and including that month). */
export function featureRow(acc: Accounts, w: World, ag: AgentStats, i: number, month: number, out: Float32Array, off: number): void {
  const b = i * M;
  let last = acc.priorLast[i];
  for (let m = month; m >= 1; m--) if (w.self[b + m - 1] > 0) { last = m; break; }
  let self3 = 0, self6 = 0, att3 = 0, fail3 = 0, fail6 = 0, otp3 = 0, otp6 = 0, cred3 = 0, ass3 = 0;
  let sx = 0, sxy = 0, sy = 0, sxx = 0, nn = 0;
  for (let k = 0; k < 6; k++) {
    const m = month - k;
    if (m < 1) break;
    const j = b + m - 1;
    const s = w.self[j];
    self6 += s;
    fail6 += w.failures[j];
    otp6 += w.otp[j];
    if (k < 3) { self3 += s; att3 += w.attempts[j]; fail3 += w.failures[j]; otp3 += w.otp[j]; cred3 += w.credits[j]; ass3 += w.assisted[j]; }
    const x = -k;
    sx += x; sy += s; sxy += x * s; sxx += x * x; nn++;
  }
  const slope = nn > 1 ? (nn * sxy - sx * sy) / (nn * sxx - sx * sx || 1) : 0;
  let streak = 0;
  for (let m = month; m >= 1 && w.dbt[b + m - 1]; m--) streak++;
  let dbtOld = 0, dbtRecent = 0;
  for (let m = Math.max(1, month - 11); m <= month; m++) {
    if (m > month - 3) dbtRecent += w.dbt[b + m - 1];
    else dbtOld += w.dbt[b + m - 1];
  }
  let lastCredit = -99;
  for (let m = month; m >= Math.max(1, month - 23); m--) if (w.credits[b + m - 1] > 0) { lastCredit = m; break; }
  const bal = w.balance[b + month - 1];
  const bal6 = month > 6 ? w.balance[b + month - 7] : w.balance[b];
  const o = off;
  out[o] = Math.min(24, month - last);
  out[o + 1] = self3;
  out[o + 2] = self6;
  out[o + 3] = slope;
  out[o + 4] = att3 ? fail3 / att3 : 0;
  out[o + 5] = fail6;
  out[o + 6] = otp3;
  out[o + 7] = otp6;
  out[o + 8] = Math.log1p(bal);
  out[o + 9] = Math.log1p(bal) - Math.log1p(bal6);
  out[o + 10] = streak;
  out[o + 11] = dbtOld > 0 && dbtRecent === 0 ? 1 : 0;
  out[o + 12] = lastCredit < 0 ? 24 : month - lastCredit;
  out[o + 13] = dbtOld + dbtRecent > 0 ? 1 : 0;
  out[o + 14] = ag.volume[acc.agent[i]];
  out[o + 15] = ag.quietShare[acc.agent[i]];
  out[o + 16] = acc.age[i];
  out[o + 17] = acc.occ[i] === 0 || acc.occ[i] === 3 ? 1 : 0;
  out[o + 18] = acc.occ[i] === 1 ? 1 : 0;
  out[o + 19] = acc.occ[i] === 2 ? 1 : 0;
  out[o + 20] = acc.female[i];
  out[o + 21] = acc.ownPhone[i];
  out[o + 22] = acc.aadhaarHers[i];
  out[o + 23] = Math.log1p(cred3);
  out[o + 24] = ass3;
  let f12 = 0, o12 = 0;
  for (let m = Math.max(1, month - 11); m <= month; m++) { f12 += w.failures[b + m - 1]; o12 += w.otp[b + m - 1]; }
  out[o + 25] = f12;
  out[o + 26] = o12;
  out[o + 27] = acc.schemes[i] ? 1 : 0;
  out[o + 28] = acc.schemes[i] & 8 ? 1 : 0;
  out[o + 29] = mapperElsewhere(acc, i, month);
  out[o + 30] = schemeExit(acc, i, month);
}

export function featurize(acc: Accounts, w: World, d: District, month: number, idx?: Int32Array | number[]): { X: Float32Array; rows: number } {
  const ag = agentStats(acc, w, d, month);
  const ids = idx ?? null;
  const rows = ids ? ids.length : acc.n;
  const X = new Float32Array(rows * NF);
  for (let r = 0; r < rows; r++) featureRow(acc, w, ag, ids ? ids[r] : r, month, X, r * NF);
  return { X, rows };
}

/** Label: no self-initiated transaction in the next 12 months. */
export function goesQuiet(w: World, i: number, month: number): number {
  const b = i * M;
  for (let m = month + 1; m <= Math.min(M, month + 12); m++) if (w.self[b + m - 1] > 0) return 0;
  return 1;
}
