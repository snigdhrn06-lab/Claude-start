// 60,000 synthetic Jan Dhan accounts and their natural 42-month history
// (24 observed months before Setu, then 18 months that the "without Setu" world plays out).
import { TOTAL_MONTHS } from '../config';
import { ASSUMPTIONS as A, CAUSES, Cause, CAUSE_INDEX } from './assumptions';
import { District } from './district';
import { hrand, poissonU } from './hash';
import { normal, stream } from './prng';

export const M = TOTAL_MONTHS; // 42
export const HEALTHY = 6; // cause code for healthy
export const CAUSE_CODES: (Cause | 'healthy')[] = [...CAUSES, 'healthy'];

export const AGE_BANDS = ['18-29', '30-44', '45-59', '60+'] as const;
export const OCCUPATIONS = ['agri-labour', 'farmer', 'homemaker', 'wage', 'small-trade', 'pensioner'] as const;
export const SCHEMES = ['pension', 'PM-KISAN', 'MGNREGA wages', 'scholarship', 'LPG subsidy'] as const;

export interface Accounts {
  n: number;
  seed: number;
  village: Uint16Array;
  block: Uint8Array;
  bank: Uint8Array; // 0 PSB, 1 RRB
  agent: Uint8Array;
  shg: Int16Array;
  female: Uint8Array;
  age: Uint8Array;
  occ: Uint8Array;
  ownPhone: Uint8Array;
  aadhaarHers: Uint8Array;
  schemes: Uint8Array; // bitmask over SCHEMES
  cause: Uint8Array; // 0..5 causes, 6 healthy (hidden ground truth)
  onset: Int16Array; // month silence starts (32767 = never)
  priorLast: Int16Array; // month of last self transaction before month 1 (<= 0)
  rate: Float32Array; // personal activity level
  gapStart: Int16Array; // migrant gap (healthy): first month, 0 = none
  gapLen: Uint8Array;
  selfBack: Int16Array; // month she comes back on her own (NEVER = no)
  someoneElse: Uint8Array;
  dupMapper: Uint8Array; // harmless duplicate mapping noise
  x: Float32Array;
  y: Float32Array;
}

/** Monthly records for one world. Index = i * M + m, m = month - 1. */
export interface World {
  self: Uint8Array;
  assisted: Uint8Array;
  attempts: Uint8Array;
  failures: Uint8Array;
  otp: Uint8Array;
  dbt: Uint8Array;
  tiny: Uint8Array; // fake same-day tiny self transactions (gaming)
  credits: Float32Array;
  balance: Float32Array;
}

export const NEVER = 32767;

export function newWorld(n: number): World {
  const s = n * M;
  return {
    self: new Uint8Array(s), assisted: new Uint8Array(s), attempts: new Uint8Array(s), failures: new Uint8Array(s),
    otp: new Uint8Array(s), dbt: new Uint8Array(s), tiny: new Uint8Array(s), credits: new Float32Array(s), balance: new Float32Array(s),
  };
}

export function cloneWorld(w: World): World {
  return {
    self: w.self.slice(), assisted: w.assisted.slice(), attempts: w.attempts.slice(), failures: w.failures.slice(), otp: w.otp.slice(),
    dbt: w.dbt.slice(), tiny: w.tiny.slice(), credits: w.credits.slice(), balance: w.balance.slice(),
  };
}

/** Deterministic DBT credit for account i in month (1-based), ignoring stops. */
export function dbtAmount(acc: Accounts, i: number, month: number): number {
  const s = acc.schemes[i];
  if (!s) return 0;
  let amt = 0;
  const seed = acc.seed;
  if (s & 1 && hrand(seed, i, month, 11) < 0.97) amt += 1000; // pension
  if (s & 2 && (month + (i % 4)) % 4 === 0) amt += 2000; // PM-KISAN instalment
  if (s & 4 && hrand(seed, i, month, 12) < 0.35) amt += 800 + Math.round(hrand(seed, i, month, 13) * 16) * 100; // MGNREGA
  if (s & 8 && (month + (i % 6)) % 6 === 0) amt += 3000; // scholarship
  if (s & 16 && hrand(seed, i, month, 14) < 0.5) amt += 250; // LPG
  return amt;
}

export function generateAccounts(seed: number, n: number, d: District, opts: { someoneElse: boolean }): Accounts {
  const r = stream(seed, 'accounts');
  const acc: Accounts = {
    n, seed,
    village: new Uint16Array(n), block: new Uint8Array(n), bank: new Uint8Array(n), agent: new Uint8Array(n), shg: new Int16Array(n),
    female: new Uint8Array(n), age: new Uint8Array(n), occ: new Uint8Array(n), ownPhone: new Uint8Array(n), aadhaarHers: new Uint8Array(n),
    schemes: new Uint8Array(n), cause: new Uint8Array(n), onset: new Int16Array(n), priorLast: new Int16Array(n), rate: new Float32Array(n),
    gapStart: new Int16Array(n), gapLen: new Uint8Array(n), selfBack: new Int16Array(n),
    someoneElse: new Uint8Array(n), dupMapper: new Uint8Array(n), x: new Float32Array(n), y: new Float32Array(n),
  };
  // villages by weight
  const totalW = d.villages.reduce((s, v) => s + v.weight, 0);
  const cum: number[] = [];
  let c = 0;
  for (const v of d.villages) { c += v.weight / totalW; cum.push(c); }

  for (let i = 0; i < n; i++) {
    const u = r();
    let vi = cum.findIndex((x) => u <= x);
    if (vi < 0) vi = cum.length - 1;
    const v = d.villages[vi];
    acc.village[i] = vi;
    acc.block[i] = v.block;
    // block's branch bank more likely
    const home = v.block % 2; // 0 PSB, 1 RRB
    acc.bank[i] = r() < 0.72 ? home : 1 - home;
    acc.agent[i] = v.agent;
    acc.shg[i] = v.shgs.length ? v.shgs[Math.floor(r() * v.shgs.length)] : -1;
    const fem = r() < A.womenShare.value ? 1 : 0;
    acc.female[i] = fem;
    const ua = r();
    const age = ua < 0.25 ? 0 : ua < 0.57 ? 1 : ua < 0.82 ? 2 : 3;
    acc.age[i] = age;
    // occupation
    let occ: number;
    const uo = r();
    if (age === 3 && uo < 0.55) occ = 5;
    else if (fem && uo < 0.38) occ = 2;
    else {
      const w = r();
      occ = w < 0.38 ? 0 : w < 0.62 ? 1 : w < 0.84 ? 3 : 4;
    }
    acc.occ[i] = occ;
    const phone = r() < (fem ? A.phoneWomen.value : A.phoneMen.value) ? 1 : 0;
    acc.ownPhone[i] = phone;
    acc.aadhaarHers[i] = phone && r() < A.aadhaarMobileHersIfPhone.value ? 1 : 0;
    let sch = 0;
    if ((age === 3 && r() < 0.8) || occ === 5) sch |= 1;
    if (occ === 1 && r() < 0.8) sch |= 2;
    if ((occ === 0 || occ === 3) && r() < 0.6) sch |= 4;
    if (age === 0 && r() < 0.3) sch |= 8;
    if (fem && r() < 0.5) sch |= 16;
    if (!sch && r() < 0.35) sch |= 4;
    acc.schemes[i] = sch;
    acc.rate[i] = A.healthySelfRate.value[0] + r() * (A.healthySelfRate.value[1] - A.healthySelfRate.value[0]);
    acc.x[i] = v.x + normal(r) * 6.5;
    acc.y[i] = v.y + normal(r) * 6.5;
    acc.dupMapper[i] = r() < 0.02 ? 1 : 0;
  }

  // Causes: exact quotas, weighted by eligibility (Efraimidis-Spirakis), so the
  // realised mix equals the assumed mix.
  acc.cause.fill(HEALTHY);
  const order: Cause[] = ['no-phone', 'moved', 'scheme-ended', 'fingerprint', 'doesnt-need'];
  const mix = A.causeMix.value;
  for (const cause of order) {
    const quota = Math.round(mix[cause as keyof typeof mix] * n);
    const keys: { i: number; k: number }[] = [];
    for (let i = 0; i < n; i++) {
      if (acc.cause[i] !== HEALTHY) continue;
      let w = 1;
      const manual = acc.occ[i] === 0 || acc.occ[i] === 3;
      if (cause === 'fingerprint') w = acc.age[i] >= 2 || manual ? A.fingerprintAgeBoost.value : 1;
      if (cause === 'no-phone') w = !acc.ownPhone[i] ? 3 * (acc.female[i] ? 1.6 : 1) : !acc.aadhaarHers[i] ? 0.6 : 0.02;
      if (cause === 'moved') w = acc.schemes[i] ? 1 : 0.0001;
      if (cause === 'scheme-ended') w = acc.schemes[i] ? (acc.schemes[i] & 8 ? 3 : 1) : 0.0001;
      keys.push({ i, k: Math.pow(r(), 1 / w) });
    }
    keys.sort((a, b) => b.k - a.k);
    for (let q = 0; q < quota && q < keys.length; q++) acc.cause[keys[q].i] = CAUSE_INDEX[cause];
  }
  const [o0, o1] = A.onsetRange.value;
  for (let i = 0; i < n; i++) {
    const cz = acc.cause[i];
    if (cz === HEALTHY || cz === CAUSE_INDEX['doesnt-need']) {
      acc.onset[i] = NEVER;
    } else {
      acc.onset[i] = Math.floor(o0 + r() * (o1 - o0 + 1));
    }
  }
  // agents who vanish turn some of their healthy accounts quiet (a spatial cluster)
  for (let i = 0; i < n; i++) {
    const ag = d.agents[acc.agent[i]];
    if (ag.goneMonth === null || acc.cause[i] !== HEALTHY) continue;
    if (r() < A.agentGoneConvert.value) {
      acc.cause[i] = CAUSE_INDEX['agent-gone'];
      acc.onset[i] = ag.goneMonth + Math.floor(-Math.log(1 - r() * 0.999) / 0.9);
    }
  }
  for (let i = 0; i < n; i++) {
    const cz = acc.cause[i];
    if (cz === CAUSE_INDEX['doesnt-need']) {
      // last self transaction before the window: geometric with the rare monthly rate
      let k = 0;
      while (k < 60 && r() > A.doesntNeedRate.value) k++;
      acc.priorLast[i] = -k;
    } else if (acc.onset[i] !== NEVER) {
      acc.priorLast[i] = Math.min(0, acc.onset[i] - 1);
    } else acc.priorLast[i] = 0;
    if (cz === HEALTHY && r() < A.migrantGap.value) { acc.gapStart[i] = 1 + Math.floor(r() * M); acc.gapLen[i] = 4 + Math.floor(r() * 12); }
    acc.selfBack[i] = NEVER;
    if (acc.onset[i] !== NEVER) {
      // she may find her own way back, some months after silence starts
      let k = 1;
      while (k < 200 && r() > A.selfReturn.value) k++;
      const back = acc.onset[i] + 3 + k;
      if (back > 1 && back <= M) acc.selfBack[i] = back;
    }
    if (opts.someoneElse && cz === HEALTHY && acc.female[i] && r() < A.someoneElse.value) acc.someoneElse[i] = 1;
  }
  return acc;
}

/** Generate the natural world (no Setu) for all 42 months. */
export function generateNatural(acc: Accounts): World {
  const w = newWorld(acc.n);
  for (let i = 0; i < acc.n; i++) simulateAccount(acc, w, i, 1, null);
  return w;
}

const FP = CAUSE_INDEX.fingerprint;
const NP = CAUSE_INDEX['no-phone'];
const MV = CAUSE_INDEX.moved;
const SE = CAUSE_INDEX['scheme-ended'];
const AG = CAUSE_INDEX['agent-gone'];
const DN = CAUSE_INDEX['doesnt-need'];

export interface Reactivation {
  month: number; // first month of renewed activity
  kind: 'fix' | 'reseed' | 'outreach' | 'fake';
  salt: number;
}

/**
 * Simulate months [fromMonth..M] for account i. With `re` set, the account is
 * reactivated from re.month (a fix worked): she transacts herself again, with relapse.
 */
export function simulateAccount(acc: Accounts, w: World, i: number, fromMonth: number, re: Reactivation | null): void {
  const s = acc.seed;
  const cz = acc.cause[i];
  const onset = acc.onset[i];
  const lam = acc.rate[i];
  const base = i * M;
  let bal = fromMonth > 1 ? w.balance[base + fromMonth - 2] : 1500 + Math.exp(normal(() => hrand(s, i, 0, 1)) * 0.6) * 900 + (cz === NP ? 2500 : 0);
  let relapsed = false;
  for (let month = fromMonth; month <= M; month++) {
    const k = base + month - 1;
    const u = (salt: number) => hrand(s, i, month, salt + (re ? re.salt * 1000 : 0));
    const ub = (salt: number) => hrand(s, i, month, salt); // base randomness, unaffected by reactivation
    const back = acc.selfBack[i] !== NEVER && month >= acc.selfBack[i];
    const inGap = acc.gapStart[i] > 0 && month >= acc.gapStart[i] && month < acc.gapStart[i] + acc.gapLen[i];
    const pre = onset === NEVER || month < onset || back;
    const reactive = re !== null && month >= re.month;
    if (reactive && !relapsed && month > re!.month && u(90) < A.relapse.value) relapsed = true;
    const activeNow = reactive ? !relapsed : pre;

    // credits
    let dbtAmt = dbtAmount(acc, i, month);
    const dbtStopped = (cz === MV || cz === SE) && !pre && !(reactive && re!.kind === 'reseed' && cz === MV);
    if (dbtStopped) dbtAmt = 0;
    let own = 0;
    if ((cz === HEALTHY || (activeNow && cz !== DN)) && ub(20) < 0.25) own = 300 + Math.round(ub(21) * 27) * 100;
    if (reactive && !relapsed && u(22) < 0.3) own = 300 + Math.round(u(23) * 15) * 100;
    w.dbt[k] = dbtAmt > 0 ? 1 : 0;
    w.credits[k] = dbtAmt + own;
    bal += dbtAmt + own;

    // self-initiated transactions
    let self = 0;
    let attempts = 0;
    let fails = 0;
    let otp = 0;
    if (reactive) {
      if (!relapsed) self = Math.max(re!.kind === 'fake' ? 0 : month === re!.month ? 1 : 0, poissonU(re!.kind === 'outreach' ? 1.1 : A.reactivatedRate.value, u(30)));
      attempts = self;
      if (self && u(31) < A.baseFailRate.value) { fails = 1; attempts++; }
    } else if (cz === DN) {
      self = ub(30) < A.doesntNeedRate.value ? 1 : 0;
      attempts = self;
    } else if (activeNow) {
      let l = lam;
      if (onset !== NEVER && month < onset && onset - month <= 3) l *= 0.45; // fading before silence
      self = inGap ? 0 : poissonU(l, ub(30));
      if (cz === FP && month < onset && onset - month <= 5) {
        const f = A.fpFailRate.value[0] + ((5 - (onset - month)) / 5) * (A.fpFailRate.value[1] - A.fpFailRate.value[0]);
        fails = poissonU((Math.max(self, 1) * f) / (1 - f), ub(32));
        attempts = self + fails;
      } else {
        attempts = self;
        if (self && ub(31) < A.baseFailRate.value * self) { fails = 1; attempts++; }
      }
      if (cz === NP && month < onset && onset - month <= 2 && ub(33) < 0.65) otp = 1;
    } else {
      // quiet after onset: give-away signals continue
      if (cz === FP && ub(34) < A.fpRetry.value) { attempts = 1 + (ub(35) < 0.4 ? 1 : 0); fails = attempts; }
      if (cz === NP && ub(36) < A.otpBlockedRetry.value) otp = 1;
    }
    if (acc.someoneElse[i] && !reactive) {
      const moved = Math.round(self * 0.85);
      self -= moved;
      w.assisted[k] = Math.min(255, moved + poissonU(0.3, ub(40)));
    } else w.assisted[k] = poissonU(activeNow ? 0.12 : 0.04, ub(40));
    if (!acc.ownPhone[i] && bal > 5000 && ub(41) < 0.02 && !otp) otp = 1; // background noise

    // gaming agents fake tiny same-day self transactions
    let tiny = 0;
    if (reactive && re!.kind === 'fake' && !relapsed) { tiny = 2 + Math.floor(u(50) * 3); self = tiny; attempts = tiny; }

    w.self[k] = Math.min(255, self);
    w.attempts[k] = Math.min(255, attempts);
    w.failures[k] = Math.min(255, fails);
    w.otp[k] = otp;
    w.tiny[k] = tiny;

    // withdrawals
    if (self > 0 && tiny === 0) {
      const frac = cz === NP && !reactive ? 0.15 : 0.55 + ub(60) * 0.35;
      bal -= bal * frac;
    } else if (tiny) bal -= 10 * tiny;
    if (w.assisted[k] > 0) bal -= bal * 0.2;
    if (bal < 0) bal = 0;
    w.balance[k] = Math.round(bal);
  }
}

// ---------- status helpers ----------

/** Month (1-based) of the last self transaction at or before `month`, else priorLast. */
export function lastSelf(acc: Accounts, w: World, i: number, month: number): number {
  const base = i * M;
  for (let m = month; m >= 1; m--) if (w.self[base + m - 1] > 0) return m;
  return acc.priorLast[i];
}

/** Inoperative: no customer-induced transaction for 24 months. */
export function isInoperative(acc: Accounts, w: World, i: number, month: number): boolean {
  return lastSelf(acc, w, i, month) <= month - 24;
}

/** Meaningful use: at least 3 of the last 6 months with a self-initiated transaction. */
export function inUse(w: World, i: number, month: number): boolean {
  const base = i * M;
  let c = 0;
  for (let m = Math.max(1, month - 5); m <= month; m++) if (w.self[base + m - 1] > 0) c++;
  return c >= 3;
}

/** Light state for Judge Mode: 0 used (gold), 1 quiet (ember), 2 inoperative (grey). */
export function lightState(acc: Accounts, w: World, i: number, month: number): number {
  const ls = lastSelf(acc, w, i, month);
  if (ls <= month - 24) return 2;
  if (ls <= month - 4) return 1;
  return 0;
}

export function inoperativeShare(acc: Accounts, w: World, month: number): number {
  let c = 0;
  for (let i = 0; i < acc.n; i++) if (isInoperative(acc, w, i, month)) c++;
  return c / acc.n;
}
