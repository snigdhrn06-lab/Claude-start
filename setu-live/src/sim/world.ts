// Orchestrates the whole simulation once, and extracts the snapshots the UI renders.
import { DEFAULT_BONUS, DEFAULT_CAPACITY, DEFAULT_K, HISTORY_MONTHS, LIVE_MONTHS } from '../config';
import { Accounts, World, M, HEALTHY, NEVER, generateAccounts, generateNatural, lightState, inUse, isInoperative, AGE_BANDS, OCCUPATIONS, SCHEMES, CAUSE_CODES } from './accounts';
import { CAUSES, CAUSE_INDEX } from './assumptions';
import { District, buildDistrict } from './district';
import { FEATURES, NF, Tier, featurize, TIER_COLS } from './features';
import { gbtContrib, gbtPredict } from './gbt';
import { softmaxProba } from './logreg';
import { Models, Prepared, TierResult, prepare, trainTier, quietAt, trueCauseLabel, DN_CODE } from './model';
import { RunOutput, Policy, runSetu, counterfactual, scorecard, ScoreRow, MonthStats, codedId, FIX_OF, LedgerEntry, Visit } from './pipeline';
import { PilotResult, analysePilot, assignArms } from './pilot';
import { powerMde } from './metrics';
import { POWER_DEFAULTS } from '../data/facts';

export interface BuildOptions { seed: number; scale: number; someoneElse: boolean }
export type Progress = (stage: string, frac: number, counters?: Record<string, number>) => void;

export interface Bundle {
  opts: BuildOptions;
  d: District;
  acc: Accounts;
  nat: World;
  cf: World;
  prep: Prepared;
  tiers: Record<Tier, Models>;
  evalSet: { X: Float32Array; rows: number[]; y: number[] };
  setu: RunOutput;
  pilot: RunOutput;
  pilotResult: PilotResult;
  arms: Uint8Array;
  policy: Policy;
  sunita: number;
}

export function defaultPolicy(threshold: number): Policy {
  return { threshold, capacity: DEFAULT_CAPACITY, bonus: DEFAULT_BONUS, shgShare: 1, k: DEFAULT_K, tier: 1, retrain: true, arms: null };
}

export function buildEvalSet(acc: Accounts, prep: Prepared, max = 3000) {
  const rows: number[] = [];
  for (let i = 0; i < acc.n && rows.length < max; i += 3) if (quietAt(prep.X24, i)) rows.push(i);
  const X = new Float32Array(rows.length * NF);
  rows.forEach((i, j) => X.set(prep.X24.subarray(i * NF, i * NF + NF), j * NF));
  return { X, rows: rows.map((_, j) => j), y: rows.map((i) => trueCauseLabel(acc, i)), ids: rows };
}

export function buildAll(opts: BuildOptions, progress: Progress): Bundle {
  progress('Drawing the district', 0.02);
  const d = buildDistrict(opts.seed);
  progress('Generating accounts', 0.06, { villages: 120, agents: 40, shgs: 30 });
  const acc = generateAccounts(opts.seed, opts.scale, d, { someoneElse: opts.someoneElse });
  progress('Simulating 24 months of history', 0.14, { accounts: acc.n });
  const nat = generateNatural(acc);
  progress('Computing features', 0.26, { accounts: acc.n, months: M });
  const prep = prepare(acc, nat, d);
  const tiers = {} as Record<Tier, Models>;
  for (const t of [1, 2, 3] as Tier[]) {
    progress(`Training the risk model (Tier ${t})`, 0.3 + (t - 1) * 0.08, { trees: 60, tier: t });
    tiers[t] = trainTier(acc, prep, opts.seed, t);
  }
  const evalSet = buildEvalSet(acc, prep);
  const policy = defaultPolicy(tiers[1].result.threshold);
  progress('Running Setu month by month', 0.56);
  const setu = runSetu(acc, d, nat, tiers[1], policy, opts.seed, evalSet, (m) => progress('Running Setu month by month', 0.56 + ((m - HISTORY_MONTHS) / LIVE_MONTHS) * 0.22, { month: m }));
  progress('Running the world without Setu', 0.8);
  const cf = counterfactual(acc, nat, opts.seed);
  progress('Simulating the 3-arm pilot', 0.84);
  const arms = assignArms(opts.seed, d.agents.length);
  const pilot = runSetu(acc, d, nat, tiers[1], { ...policy, arms, retrain: false }, opts.seed, evalSet, (m) => progress('Simulating the 3-arm pilot', 0.84 + ((m - HISTORY_MONTHS) / LIVE_MONTHS) * 0.1, { month: m }));
  progress('Bootstrapping confidence bands', 0.95, { resamples: 500 });
  const pilotResult = analysePilot(acc, d, pilot, arms, opts.seed, 500);
  const sunita = pickSunita(acc, setu);
  progress('Ready', 1);
  return { opts, d, acc, nat, cf, prep, tiers, evalSet, setu, pilot, pilotResult, arms, policy, sunita };
}

export function pickSunita(acc: Accounts, run: RunOutput): number {
  const st = run.state;
  let best = -1, bestScore = -Infinity;
  for (let i = 0; i < acc.n; i++) {
    if (!acc.female[i] || acc.cause[i] !== CAUSE_INDEX.fingerprint) continue;
    let s = 0;
    if (acc.age[i] === 3) s += 4;
    if (acc.schemes[i] & 1) s += 4;
    const o = acc.onset[i];
    if (o >= 9 && o <= 17) s += 3;
    if (st.visitOwner[i] === 1 && st.visitSuccess[i] && st.visitMonth[i] <= 27) s += 6;
    if (st.reactivatedAt[i] !== NEVER) s += 2;
    if (inUse(st.w, i, 33)) s += 2;
    if (st.causeLive[i] === CAUSE_INDEX.fingerprint) s += 2;
    s -= Math.abs(o - 13) * 0.05;
    if (s > bestScore) { bestScore = s; best = i; }
  }
  return best;
}

export const accId = (i: number) => 'SYN-' + String(100000 + ((i * 7919) % 900000)).padStart(6, '0');
export const maskId = (i: number) => { const s = accId(i); return s.slice(0, 5) + '••' + s.slice(-3); };

// ---------------------------------------------------------------------------
// Judge Mode snapshot
// ---------------------------------------------------------------------------
export interface AccountRecord {
  credits: number[]; dbt: number[]; self: number[]; attempts: number[]; failures: number[]; otp: number[]; balance: number[]; tiny: number[]; assisted: number[];
}

export function record(w: World, i: number): AccountRecord {
  const sl = <T extends ArrayLike<number>>(a: T) => Array.from({ length: M }, (_, m) => a[i * M + m]);
  return { credits: sl(w.credits), dbt: sl(w.dbt), self: sl(w.self), attempts: sl(w.attempts), failures: sl(w.failures), otp: sl(w.otp), balance: sl(w.balance), tiny: sl(w.tiny), assisted: sl(w.assisted) };
}

export interface ReasonCode { key: string; label: string; contrib: number; value: number }

export function reasonCodes(b: Bundle, i: number, month: number, tier: Tier = 1): { risk: number; reasons: ReasonCode[]; causeProba: number[] } {
  const w = month > HISTORY_MONTHS ? b.setu.state.w : b.nat;
  const { X } = featurize(b.acc, w, b.d, Math.min(M, month), [i]);
  const m = b.tiers[tier];
  const risk = gbtPredict(m.risk, X, 1)[0];
  const c = gbtContrib(m.risk, X, 0);
  const reasons = m.risk.cols
    .map((col, j) => ({ key: FEATURES[col].key, label: FEATURES[col].label, contrib: c[j], value: X[col] }))
    .sort((a, b2) => Math.abs(b2.contrib) - Math.abs(a.contrib))
    .slice(0, 3);
  const p = new Float64Array(6);
  softmaxProba(month > HISTORY_MONTHS ? b.setu.state.causeModel : m.cause, X, 0, p);
  return { risk, reasons, causeProba: Array.from(p) };
}

export interface JudgeData {
  seed: number;
  n: number;
  district: District;
  ax: Float32Array; ay: Float32Array;
  female: Uint8Array;
  cause: Uint8Array; // true (hidden) cause
  lightSetu: Uint8Array; // n × M
  lightCf: Uint8Array;
  bandLive: Uint8Array;
  causeLive: Int8Array;
  visitMonth: Int16Array;
  visitOwner: Uint8Array;
  reactivatedAt: Int16Array;
  inopShare: number[]; // natural world per month
  inopShareSetu: number[];
  inUseSetu: number[]; inUseCf: number[]; inUseWomenSetu: number[]; inUseWomenCf: number[];
  quietByCause: number[]; quietTotal: number;
  signatures: number[][]; // per cause, 13 values (onset −6..+6)
  sigLabels: string[];
  tiers: TierResult[];
  threshold: number;
  extractRows: { id: string; village: string; month: number; credits: number; dbt: number; self: number; assisted: number; fail: number; otp: number; balance: number }[];
  heat: { cols: string[]; rows: number[][] };
  samples: { id: string; cause: number; risk: number; reasons: ReasonCode[] }[];
  live: MonthStats[];
  causeAccCurve: number[];
  routeLines: { i: number; owner: number; ownerId: number; cause: number }[];
  sunita: {
    i: number; id: string; masked: string; coded: string; age: string; occupation: string; village: string; agentName: string; agentCode: string; agentId: number;
    natural: AccountRecord; setu: AccountRecord; onset: number; visitMonth: number; risk: number; reasons: ReasonCode[]; predicted: number;
    worklist: { id: string; village: string; cause: number; risk: number; fix: string; rail: string; consent: boolean; isSunita: boolean }[];
    load: number; capacity: number;
  };
  scorecard: ScoreRow[]; scorecardCf: ScoreRow[];
  ledger: { agentId: number; agentName: string; entries: LedgerEntry[]; held: LedgerEntry[]; heldAgent: string };
  pilot: PilotResult;
  power: ReturnType<typeof powerMde> & typeof POWER_DEFAULTS;
  matchSuccess: { matched: number; mismatched: number; matchedN: number; mismatchedN: number };
}

export function judgeData(b: Bundle): JudgeData {
  const { acc, d, nat, cf } = b;
  const st = b.setu.state;
  const n = acc.n;
  const lightSetu = new Uint8Array(n * M), lightCf = new Uint8Array(n * M);
  for (let i = 0; i < n; i++)
    for (let m = 1; m <= M; m++) {
      lightSetu[i * M + m - 1] = lightState(acc, st.w, i, m);
      lightCf[i * M + m - 1] = lightState(acc, cf, i, m);
    }
  const inopShare: number[] = [], inopShareSetu: number[] = [], inUseSetu: number[] = [], inUseCf: number[] = [], iwS: number[] = [], iwC: number[] = [];
  let women = 0;
  for (let i = 0; i < n; i++) women += acc.female[i];
  for (let m = 1; m <= M; m++) {
    let a = 0, bb = 0, c = 0, e = 0, f = 0, g = 0;
    for (let i = 0; i < n; i++) {
      if (isInoperative(acc, nat, i, m)) a++;
      if (isInoperative(acc, st.w, i, m)) bb++;
      const us = inUse(st.w, i, m), uc = inUse(cf, i, m);
      if (us) { c++; if (acc.female[i]) f++; }
      if (uc) { e++; if (acc.female[i]) g++; }
    }
    inopShare.push(a / n); inopShareSetu.push(bb / n); inUseSetu.push(c / n); inUseCf.push(e / n); iwS.push(f / women); iwC.push(g / women);
  }
  // quiet accounts at month 24 by true cause
  const quietByCause = new Array(6).fill(0);
  let quietTotal = 0;
  for (let i = 0; i < n; i++) if (quietAt(b.prep.X24, i)) { quietByCause[trueCauseLabel(acc, i)]++; quietTotal++; }

  // cause signatures: mean signal around onset
  const sig: number[][] = Array.from({ length: 6 }, () => new Array(13).fill(0));
  const sigN: number[][] = Array.from({ length: 6 }, () => new Array(13).fill(0));
  const vol = agentVolumes(b);
  for (let i = 0; i < n; i++) {
    const c = acc.cause[i];
    if (c === HEALTHY) continue;
    const o = c === DN_CODE ? 12 + (i % 8) : acc.onset[i];
    if (o === NEVER) continue;
    for (let k = -6; k <= 6; k++) {
      const m = o + k;
      if (m < 1 || m > 24) continue;
      const j = i * M + m - 1;
      let v = 0;
      if (c === 0) v = nat.failures[j];
      else if (c === 1) v = nat.otp[j];
      else if (c === 2) v = nat.dbt[j];
      else if (c === 3) v = nat.credits[j] > 0 ? 1 : 0;
      else if (c === 4) v = vol[acc.agent[i] * M + m - 1];
      else v = nat.balance[j];
      sig[c][k + 6] += v;
      sigN[c][k + 6]++;
    }
  }
  const signatures = sig.map((row, c) => {
    const vals = row.map((v, k) => (sigN[c][k] ? v / sigN[c][k] : 0));
    const mx = Math.max(...vals, 1e-9);
    return vals.map((v) => v / mx);
  });

  // extract rows (month 24), masked
  const extractRows = [];
  for (let k = 0; k < 64; k++) {
    const i = (k * 937 + 11) % n;
    const j = i * M + 23;
    extractRows.push({ id: maskId(i), village: d.villages[acc.village[i]].code, month: 24, credits: Math.round(nat.credits[j]), dbt: nat.dbt[j], self: nat.self[j], assisted: nat.assisted[j], fail: nat.failures[j], otp: nat.otp[j], balance: Math.round(nat.balance[j]) });
  }
  // heatmap: 40 accounts × features, percentile-normalised per column
  const heatIds = Array.from({ length: 40 }, (_, k) => (k * 1499 + 5) % n);
  const cols = TIER_COLS[3];
  const heatRows = heatIds.map((i) => cols.map((c) => b.prep.X24[i * NF + c]));
  const norm = cols.map((_, cj) => {
    const vals = heatRows.map((r) => r[cj]);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    return (v: number) => (hi > lo ? (v - lo) / (hi - lo) : 0.5);
  });
  const heat = { cols: cols.map((c) => FEATURES[c].label), rows: heatRows.map((r) => r.map((v, cj) => norm[cj](v))) };

  // three sample flagged accounts with distinct predicted causes
  const samples: JudgeData['samples'] = [];
  const want = [CAUSE_INDEX['no-phone'], CAUSE_INDEX.moved, CAUSE_INDEX['agent-gone']];
  for (const wc of want) {
    for (let i = 0; i < n; i++) {
      if (st.bandLive[i] === 2 && st.causeLive[i] === wc && acc.cause[i] === wc) {
        const rc = reasonCodes(b, i, 24);
        samples.push({ id: maskId(i), cause: wc, risk: rc.risk, reasons: rc.reasons });
        break;
      }
    }
  }
  // routing lines at go-live
  const v25 = b.setu.visitsByMonth[0];
  const routeLines = v25.filter((_, k) => k % Math.max(1, Math.floor(v25.length / 1400)) === 0).map((v) => ({ i: v.i, owner: v.owner === 'agent' ? 1 : v.owner === 'shg' ? 2 : 3, ownerId: v.ownerId, cause: v.cause }));

  // Sunita
  const si = b.sunita;
  const sAgent = d.agents[acc.agent[si]];
  const vm = st.visitMonth[si] === NEVER ? 25 : st.visitMonth[si];
  const visitsThatMonth: Visit[] = b.setu.visitsByMonth[vm - 25] ?? [];
  const wl = visitsThatMonth.filter((v) => v.owner === 'agent' && v.ownerId === sAgent.id).slice(0, 12);
  if (!wl.some((v) => v.i === si)) wl.splice(Math.min(2, wl.length), 0, { i: si, owner: 'agent', ownerId: sAgent.id, cause: 0, priority: 1, success: true, matched: true, fake: false });
  const rcS = reasonCodes(b, si, 24);
  const sunita: JudgeData['sunita'] = {
    i: si, id: accId(si), masked: maskId(si), coded: codedId(b.opts.seed, si, vm),
    age: AGE_BANDS[acc.age[si]], occupation: OCCUPATIONS[acc.occ[si]], village: d.villages[acc.village[si]].name, agentName: sAgent.name, agentCode: sAgent.code, agentId: sAgent.id,
    natural: record(nat, si), setu: record(st.w, si), onset: acc.onset[si], visitMonth: vm, risk: st.riskLive[si], reasons: rcS.reasons, predicted: st.causeLive[si],
    worklist: wl.map((v) => {
      const c = st.causeHist[v.i * LIVE_MONTHS + (vm - 25)] >= 0 ? st.causeHist[v.i * LIVE_MONTHS + (vm - 25)] : v.cause;
      return { id: maskId(v.i), village: d.villages[acc.village[v.i]].name, cause: c, risk: st.riskHist[v.i * LIVE_MONTHS + (vm - 25)], fix: FIX_OF(c).fix, rail: FIX_OF(c).rail, consent: c === CAUSE_INDEX['scheme-ended'], isSunita: v.i === si };
    }),
    load: b.setu.stats[vm - 25]?.route.agentLoad[sAgent.id] ?? 0,
    capacity: b.policy.capacity,
  };

  // ledger: the agent with the most released payouts, plus one held payout
  const byAgent = new Map<number, LedgerEntry[]>();
  for (const e of b.setu.ledger) if (e.agent < 100) { const l = byAgent.get(e.agent) ?? []; l.push(e); byAgent.set(e.agent, l); }
  let la = sAgent.id;
  if ((byAgent.get(la)?.length ?? 0) < 6) la = [...byAgent.entries()].sort((x, y) => y[1].length - x[1].length)[0]?.[0] ?? la;
  const held = b.setu.ledger.filter((e) => e.status === 'held');
  const heldAgent = held[0] ? d.agents[held[0].agent]?.code ?? '' : '';

  let mN = 0, mS = 0, xN = 0, xS = 0;
  for (const s of b.setu.stats) { mN += s.visit.matched; mS += s.visit.matchedSuccess; xN += s.visit.mismatched; xS += s.visit.mismatchedSuccess; }

  return {
    seed: b.opts.seed, n, district: d, ax: acc.x, ay: acc.y, female: acc.female, cause: acc.cause, lightSetu, lightCf,
    bandLive: st.bandLive, causeLive: st.causeLive, visitMonth: st.visitMonth, visitOwner: st.visitOwner, reactivatedAt: st.reactivatedAt,
    inopShare, inopShareSetu, inUseSetu, inUseCf, inUseWomenSetu: iwS, inUseWomenCf: iwC,
    quietByCause, quietTotal, signatures, sigLabels: ['Fingerprint failures', 'OTP-blocked attempts', 'DBT credit arrives', 'Any credit arrives', "Agent's volume", 'Balance'],
    tiers: [b.tiers[1].result, b.tiers[2].result, b.tiers[3].result], threshold: b.policy.threshold,
    extractRows, heat, samples, live: b.setu.stats, causeAccCurve: b.setu.causeAccCurve, routeLines, sunita,
    scorecard: scorecard(acc, st.w, 24, M), scorecardCf: scorecard(acc, cf, 24, M),
    ledger: { agentId: la, agentName: d.agents[la].name, entries: byAgent.get(la) ?? [], held: held.slice(0, 6), heldAgent },
    pilot: b.pilotResult,
    power: { ...POWER_DEFAULTS, ...powerMde(POWER_DEFAULTS) },
    matchSuccess: { matched: mN ? mS / mN : 0, mismatched: xN ? xS / xN : 0, matchedN: mN, mismatchedN: xN },
  };
}

function agentVolumes(b: Bundle): Float32Array {
  const { acc, d, nat } = b;
  const v = new Float32Array(d.agents.length * M);
  const c = new Float32Array(d.agents.length);
  for (let i = 0; i < acc.n; i++) c[acc.agent[i]]++;
  for (let i = 0; i < acc.n; i++) for (let m = 1; m <= M; m++) v[acc.agent[i] * M + m - 1] += nat.self[i * M + m - 1];
  for (let a = 0; a < d.agents.length; a++) {
    const g = d.agents[a].goneMonth;
    for (let m = 1; m <= M; m++) v[a * M + m - 1] = g !== null && g <= m ? 0 : v[a * M + m - 1] / c[a];
  }
  return v;
}

export { CAUSES, SCHEMES, OCCUPATIONS, AGE_BANDS, CAUSE_CODES };
