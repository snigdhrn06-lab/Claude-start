// The simulation service. Runs inside the Web Worker (or on the main thread as a fallback).
import { HISTORY_MONTHS, LIVE_MONTHS } from '../config';
import { M, NEVER, inUse, isInoperative, lightState, AGE_BANDS, OCCUPATIONS, SCHEMES } from './accounts';
import { ASSUMPTIONS as A, CAUSES, CAUSE_FIX, CAUSE_INDEX } from './assumptions';
import { FEATURES, NF, featurize, Tier } from './features';
import { Bundle, BuildOptions, Progress, buildAll, judgeData, JudgeData, accId, maskId, reasonCodes, record, AccountRecord, ReasonCode, defaultPolicy } from './world';
import { codedId, runSetu, scorecard, ScoreRow, MonthStats } from './pipeline';
import { powerMde } from './metrics';
import { TierResult, DN_CODE, trainTier } from './model';
import { factNum } from '../data/facts';

let B: Bundle | null = null;
const extraOutcomes: { agent: number; i: number; outcome: string }[] = [];

export interface AccountDetail {
  i: number; id: string; masked: string; coded: string; female: boolean; age: string; occupation: string; village: string; villageCode: string; block: string; bank: string;
  agent: string; agentCode: string; shg: string | null; ownPhone: boolean; aadhaarHers: boolean; schemes: string[];
  month: number; risk: number; band: 'High' | 'Watch' | 'Low'; reasons: ReasonCode[]; causeProba: number[]; predicted: number; trueCause: string;
  fix: string; rail: string; owner: string; features: { label: string; value: number }[];
  natural: AccountRecord; setu: AccountRecord; inUseNow: boolean; inoperativeNow: boolean; useCount6: number; visitMonth: number | null; reactivatedAt: number | null; lights: number[];
}

export interface SearchRow { i: number; masked: string; village: string; gender: 'W' | 'M'; age: string; risk: number; band: 'High' | 'Watch' | 'Low'; predicted: number; inUse: boolean; inoperative: boolean }

export interface HubView {
  month: number;
  villages: { id: number; code: string; name: string; x: number; y: number; flags: number[]; total: number; suppressed: boolean[] }[];
  campaign: { code: string; name: string; block: string; flags: number; women: number; score: number }[];
  segments: { gender: string; age: string; occupation: string; accounts: number; quiet: number; share: number }[];
  chapterV: { block: string; gender: string; accounts: number; inUse: number; inoperative: number; share: number }[];
  overdraft: { masked: string; village: string; gender: string; monthsInUse: number }[];
  overdraftCount: number;
  scorecard: ScoreRow[];
  scorecardCf: ScoreRow[];
}

export interface AgentView {
  agentId: number; code: string; name: string; village: string; month: number; gone: boolean; gaming: boolean;
  visits: { i: number; masked: string; village: string; cause: number; risk: number; fix: string; rail: string; consent: boolean; outcome: string; hindiCause: string }[];
  capacity: number; load: number;
  earnings: { baseEstimate: number; released: number; pending: number; held: number; releasedCount: number; pendingCount: number };
  agents: { id: number; code: string; name: string }[];
}

export interface ExportView {
  month: number; k: number; released: number; suppressedCells: number; suppressedAccounts: number;
  rows: { coded_id: string; village: string; cause: string; fix: string; rail: string; owner: string; risk_band: string }[];
  diff: { village: string; cause: string; before: number; after: number }[];
  fieldsDropped: string[];
}

export interface SandboxParams {
  threshold: number; capacity: number; bonus: number; shgShare: number; tier: Tier; stage0Share: number; k: number; someoneElse: boolean;
}
export interface SandboxResult {
  params: SandboxParams;
  broughtIntoUse: number; broughtWomen: number; broughtMen: number; fairness: number;
  costPerAccount: number; bonusPaid: number; visits: number; suppressedCells: number; suppressedAccounts: number; flaggedPerMonth: number;
  causeAcc: number; precision: number; recall: number; f2: number;
  inUseSetu: number[]; inUseCf: number[];
  elapsedMs: number;
}

export const api = {
  async init(opts: BuildOptions, progress: Progress): Promise<JudgeData> {
    B = buildAll(opts, progress);
    return judgeData(B);
  },

  monthStats(): MonthStats[] {
    return B!.setu.stats;
  },

  tierResults(): TierResult[] {
    return [B!.tiers[1].result, B!.tiers[2].result, B!.tiers[3].result];
  },

  account(i: number, month: number, world: 'setu' | 'cf' = 'setu'): AccountDetail {
    const b = B!;
    const { acc, d } = b;
    const st = b.setu.state;
    const w = month > HISTORY_MONTHS ? (world === 'setu' ? st.w : b.cf) : b.nat;
    const rc = reasonCodes(b, i, Math.max(1, month - 1));
    const mo = month - HISTORY_MONTHS - 1;
    const predicted = mo >= 0 ? st.causeHist[i * LIVE_MONTHS + mo] : rc.causeProba.indexOf(Math.max(...rc.causeProba));
    const pc = predicted >= 0 ? predicted : rc.causeProba.indexOf(Math.max(...rc.causeProba));
    const risk = mo >= 0 ? st.riskHist[i * LIVE_MONTHS + mo] : rc.risk;
    const thr = b.policy.threshold;
    const { X } = featurize(acc, w, d, Math.max(1, month - 1), [i]);
    let c6 = 0;
    for (let m = Math.max(1, month - 5); m <= month; m++) if (w.self[i * M + m - 1] > 0) c6++;
    const cause = CAUSES[pc];
    const ag = d.agents[acc.agent[i]];
    const schemes: string[] = [];
    SCHEMES.forEach((s, k) => { if (acc.schemes[i] & (1 << k)) schemes.push(s); });
    const v = d.villages[acc.village[i]];
    return {
      i, id: accId(i), masked: maskId(i), coded: codedId(b.opts.seed, i, month), female: !!acc.female[i], age: AGE_BANDS[acc.age[i]], occupation: OCCUPATIONS[acc.occ[i]],
      village: v.name, villageCode: v.code, block: d.blocks[acc.block[i]].name, bank: acc.bank[i] ? 'Regional rural bank' : 'Public sector bank',
      agent: ag.name, agentCode: ag.code, shg: acc.shg[i] >= 0 ? d.shgs[acc.shg[i]].name : null, ownPhone: !!acc.ownPhone[i], aadhaarHers: !!acc.aadhaarHers[i], schemes,
      month, risk, band: risk >= thr ? 'High' : risk >= thr / 2 ? 'Watch' : 'Low', reasons: rc.reasons, causeProba: rc.causeProba, predicted: pc,
      trueCause: acc.cause[i] === 6 ? 'healthy' : CAUSES[acc.cause[i]],
      fix: CAUSE_FIX[cause].fix, rail: CAUSE_FIX[cause].rail, owner: CAUSE_FIX[cause].owner,
      features: FEATURES.map((f, k) => ({ label: f.label, value: X[k] })),
      natural: record(b.nat, i), setu: record(st.w, i), inUseNow: inUse(w, i, month), inoperativeNow: isInoperative(acc, w, i, month), useCount6: c6,
      visitMonth: st.visitMonth[i] === NEVER ? null : st.visitMonth[i], reactivatedAt: st.reactivatedAt[i] === NEVER ? null : st.reactivatedAt[i],
      lights: Array.from({ length: M }, (_, m) => lightState(acc, st.w, i, m + 1)),
    };
  },

  search(q: string, filter: { band?: string; cause?: number; gender?: string }, month: number, offset = 0, limit = 50): { rows: SearchRow[]; total: number } {
    const b = B!;
    const { acc, d } = b;
    const st = b.setu.state;
    const mo = Math.max(0, month - HISTORY_MONTHS - 1);
    const w = month > HISTORY_MONTHS ? st.w : b.nat;
    const thr = b.policy.threshold;
    const rows: SearchRow[] = [];
    let total = 0;
    const qq = q.trim().toUpperCase();
    // sorted by risk desc: build index lazily
    const idx = sortedByRisk(mo);
    for (const i of idx) {
      const risk = st.riskHist[i * LIVE_MONTHS + mo];
      const band = risk >= thr ? 'High' : risk >= thr / 2 ? 'Watch' : 'Low';
      if (filter.band && filter.band !== band) continue;
      const pc = st.causeHist[i * LIVE_MONTHS + mo];
      if (filter.cause !== undefined && filter.cause >= 0 && pc !== filter.cause) continue;
      if (filter.gender && (filter.gender === 'W') !== !!acc.female[i]) continue;
      if (qq && !accId(i).includes(qq) && !d.villages[acc.village[i]].code.includes(qq) && !d.villages[acc.village[i]].name.toUpperCase().includes(qq)) continue;
      total++;
      if (total > offset && rows.length < limit)
        rows.push({ i, masked: maskId(i), village: d.villages[acc.village[i]].name, gender: acc.female[i] ? 'W' : 'M', age: AGE_BANDS[acc.age[i]], risk, band, predicted: pc, inUse: inUse(w, i, month), inoperative: isInoperative(acc, w, i, month) });
    }
    return { rows, total };
  },

  findId(id: string): number {
    const b = B!;
    for (let i = 0; i < b.acc.n; i++) if (accId(i) === id.trim().toUpperCase()) return i;
    return -1;
  },

  hub(month: number, filter: { cause?: number; bank?: number; gender?: number }): HubView {
    const b = B!;
    const { acc, d } = b;
    const st = b.setu.state;
    const mo = Math.max(0, Math.min(LIVE_MONTHS - 1, month - HISTORY_MONTHS - 1));
    const w = month > HISTORY_MONTHS ? st.w : b.nat;
    const thr = b.policy.threshold;
    const k = b.policy.k;
    const vf = d.villages.map(() => new Array(6).fill(0));
    const vw = d.villages.map(() => 0);
    for (let i = 0; i < acc.n; i++) {
      if (st.riskHist[i * LIVE_MONTHS + mo] < thr) continue;
      if (filter.bank !== undefined && filter.bank >= 0 && acc.bank[i] !== filter.bank) continue;
      if (filter.gender !== undefined && filter.gender >= 0 && acc.female[i] !== filter.gender) continue;
      const c = st.causeHist[i * LIVE_MONTHS + mo];
      if (c < 0) continue;
      if (filter.cause !== undefined && filter.cause >= 0 && c !== filter.cause) continue;
      vf[acc.village[i]][c]++;
      if (acc.female[i] && c !== DN_CODE) vw[acc.village[i]]++;
    }
    const villages = d.villages.map((v, j) => {
      const sup = vf[j].map((x) => x > 0 && x < k);
      const flags = vf[j].map((x, c) => (sup[c] ? 0 : x));
      return { id: j, code: v.code, name: v.name, x: v.x, y: v.y, flags, total: flags.reduce((s, x) => s + x, 0), suppressed: sup };
    });
    const campaign = villages
      .map((v) => {
        const fixable = v.flags.reduce((s, x, c) => s + (c === DN_CODE ? 0 : x), 0);
        return { code: v.code, name: v.name, block: d.blocks[d.villages[v.id].block].name, flags: fixable, women: vw[v.id], score: fixable };
      })
      .sort((a, c) => c.score - a.score)
      .slice(0, 15);
    // NSFI II.2: underserved segments
    const seg = new Map<string, { gender: string; age: string; occupation: string; accounts: number; quiet: number }>();
    const cv = new Map<string, { block: string; gender: string; accounts: number; inUse: number; inoperative: number }>();
    const od: HubView['overdraft'] = [];
    let odCount = 0;
    for (let i = 0; i < acc.n; i++) {
      const g = acc.female[i] ? 'Women' : 'Men';
      const key = g + acc.age[i] + acc.occ[i];
      const s = seg.get(key) ?? { gender: g, age: AGE_BANDS[acc.age[i]], occupation: OCCUPATIONS[acc.occ[i]], accounts: 0, quiet: 0 };
      s.accounts++;
      const u = inUse(w, i, month);
      if (!u) s.quiet++;
      seg.set(key, s);
      const ck = acc.block[i] + g;
      const c = cv.get(ck) ?? { block: d.blocks[acc.block[i]].name, gender: g, accounts: 0, inUse: 0, inoperative: 0 };
      c.accounts++;
      if (u) c.inUse++;
      if (isInoperative(acc, w, i, month)) c.inoperative++;
      cv.set(ck, c);
      // II.3(d): 6 months of regular use = 3-of-6 held for 6 consecutive months
      let ok = month >= 6;
      for (let m = month - 5; m <= month && ok; m++) if (m < 1 || !inUse(w, i, m)) ok = false;
      if (ok && st.reactivatedAt[i] !== NEVER) {
        odCount++;
        if (od.length < 30) od.push({ masked: maskId(i), village: d.villages[acc.village[i]].name, gender: g, monthsInUse: month - st.reactivatedAt[i] + 1 });
      }
    }
    const segments = [...seg.values()].filter((s) => s.accounts >= 200).map((s) => ({ ...s, share: s.quiet / s.accounts })).sort((a, c) => c.share - a.share).slice(0, 12);
    const chapterV = [...cv.values()].map((c) => ({ ...c, share: c.inUse / c.accounts })).sort((a, c) => a.block.localeCompare(c.block) || c.gender.localeCompare(a.gender));
    const to = Math.max(HISTORY_MONTHS, Math.min(M, month));
    return { month, villages, campaign, segments, chapterV, overdraft: od, overdraftCount: odCount, scorecard: scorecard(acc, st.w, HISTORY_MONTHS, to), scorecardCf: scorecard(acc, b.cf, HISTORY_MONTHS, to) };
  },

  agentView(agentId: number, month: number): AgentView {
    const b = B!;
    const { acc, d } = b;
    const st = b.setu.state;
    const mo = Math.max(0, Math.min(LIVE_MONTHS - 1, month - HISTORY_MONTHS - 1));
    const ag = d.agents[agentId];
    const vis = (b.setu.visitsByMonth[mo] ?? []).filter((v) => v.owner === 'agent' && v.ownerId === agentId);
    const HINDI: Record<string, string> = {
      fingerprint: 'अंगूठा काम नहीं करता', 'no-phone': 'अपना फ़ोन नहीं', moved: 'पैसा दूसरे खाते में', 'scheme-ended': 'योजना बंद', 'agent-gone': 'एजेंट नहीं रहा', 'doesnt-need': 'ज़रूरत नहीं',
    };
    const visits = vis.map((v) => {
      const c = st.causeHist[v.i * LIVE_MONTHS + mo] >= 0 ? st.causeHist[v.i * LIVE_MONTHS + mo] : v.cause;
      const ex = extraOutcomes.find((e) => e.i === v.i && e.agent === agentId);
      return {
        i: v.i, masked: maskId(v.i), village: d.villages[acc.village[v.i]].name, cause: c, risk: st.riskHist[v.i * LIVE_MONTHS + mo],
        fix: CAUSE_FIX[CAUSES[c]].fix, rail: CAUSE_FIX[CAUSES[c]].rail, consent: c === CAUSE_INDEX['scheme-ended'],
        outcome: ex ? ex.outcome : month > HISTORY_MONTHS + mo ? (v.fake ? 'Reported resolved' : v.success ? 'Resolved' : 'Not resolved') : 'Pending',
        hindiCause: HINDI[CAUSES[c]],
      };
    });
    let released = 0, pending = 0, held = 0, rc = 0, pc = 0;
    for (const e of b.setu.ledger) {
      if (e.agent !== agentId || e.month > month) continue;
      if (e.status === 'held') held += e.amount; else { released += e.amount; rc++; }
    }
    for (let i = 0; i < acc.n; i++) if (st.servedBy[i] === agentId && st.visitSuccess[i] && !(st.paid[i] && b.setu.ledger.some((e) => e.i === i && e.month <= month))) { if (st.reactivatedAt[i] <= month) { pending += 100; pc++; } }
    // base commission estimate: agent's transaction volume this month × ₹15 cap (fact: bc_pay_today)
    let tx = 0;
    for (let i = 0; i < acc.n; i++) if (acc.agent[i] === agentId) tx += st.w.self[i * M + Math.min(M, month) - 1];
    const base = Math.round(tx * factNum('bc_pay_today') * 0.4);
    return {
      agentId, code: ag.code, name: ag.name, village: d.villages.find((v) => v.agent === agentId)?.name ?? '', month,
      gone: ag.goneMonth !== null && ag.goneMonth <= month, gaming: ag.gaming,
      visits, capacity: b.policy.capacity, load: vis.length,
      earnings: { baseEstimate: base, released, pending, held, releasedCount: rc, pendingCount: pc },
      agents: d.agents.map((a) => ({ id: a.id, code: a.code, name: a.name })),
    };
  },

  // The coded flags file that crosses the bank boundary for one month, after the privacy gate.
  exportFlags(month: number): ExportView {
    const b = B!;
    const { acc, d } = b;
    const st = b.setu.state;
    const thr = b.policy.threshold, k = b.policy.k;
    const cells = (m: number) => {
      const mo = Math.max(0, Math.min(LIVE_MONTHS - 1, m - HISTORY_MONTHS - 1));
      const cnt = new Map<string, number[]>();
      for (let i = 0; i < acc.n; i++) {
        if (st.riskHist[i * LIVE_MONTHS + mo] < thr) continue;
        const c = st.causeHist[i * LIVE_MONTHS + mo];
        if (c < 0) continue;
        const key = `${acc.village[i]}|${c}`;
        const a = cnt.get(key) ?? [];
        a.push(i);
        cnt.set(key, a);
      }
      return cnt;
    };
    const now = cells(month);
    const prev = month > HISTORY_MONTHS + 1 ? cells(month - 1) : new Map<string, number[]>();
    const rows: ExportView['rows'] = [];
    let suppressedCells = 0, suppressedAccounts = 0, released = 0;
    for (const [key, ids] of now) {
      if (ids.length < k) { suppressedCells++; suppressedAccounts += ids.length; continue; }
      const [v, c] = key.split('|').map(Number);
      for (const i of ids) {
        released++;
        if (rows.length < 400) rows.push({ coded_id: codedId(b.opts.seed, i, month), village: d.villages[v].code, cause: CAUSES[c], fix: CAUSE_FIX[CAUSES[c]].fix, rail: CAUSE_FIX[CAUSES[c]].rail, owner: CAUSE_FIX[CAUSES[c]].owner, risk_band: 'High' });
      }
    }
    const diff: ExportView['diff'] = [];
    const keys = new Set([...now.keys(), ...prev.keys()]);
    for (const key of keys) {
      const a = now.get(key)?.length ?? 0, p0 = prev.get(key)?.length ?? 0;
      const ra = a >= k ? a : 0, rp = p0 >= k ? p0 : 0;
      if (ra === rp) continue;
      const [v, c] = key.split('|').map(Number);
      diff.push({ village: d.villages[v].code, cause: CAUSES[c], before: rp, after: ra });
    }
    diff.sort((x, y) => Math.abs(y.after - y.before) - Math.abs(x.after - x.before));
    return { month, k, released, suppressedCells, suppressedAccounts, rows, diff: diff.slice(0, 40), fieldsDropped: ['name', 'Aadhaar number', 'phone', 'account number', 'exact balance', 'transaction history'] };
  },

  recordOutcome(agent: number, i: number, outcome: string): number {
    const k = extraOutcomes.findIndex((e) => e.i === i && e.agent === agent);
    if (k >= 0) extraOutcomes.splice(k, 1);
    extraOutcomes.push({ agent, i, outcome });
    return extraOutcomes.length;
  },

  async sandbox(p: SandboxParams): Promise<SandboxResult> {
    const t0 = performance.now();
    let b = B!;
    if (p.someoneElse !== b.opts.someoneElse) {
      b = buildAll({ ...b.opts, someoneElse: p.someoneElse }, () => {});
    }
    const models = b.tiers[p.tier];
    let causeModels = models;
    if (Math.abs(p.stage0Share - A.stage0Share.value) > 1e-6) {
      causeModels = trainTier(b.acc, b.prep, b.opts.seed, p.tier, { stage0Share: p.stage0Share });
    }
    const pol = { ...defaultPolicy(p.threshold), capacity: p.capacity, bonus: p.bonus, shgShare: p.shgShare, k: p.k, tier: p.tier, retrain: false };
    const run = runSetu(b.acc, b.d, b.nat, { risk: models.risk, cause: causeModels.cause, stage0: causeModels.stage0 }, pol, b.opts.seed, b.evalSet);
    const { acc } = b;
    let bw = 0, bm = 0, w = 0, m = 0;
    const end = M;
    for (let i = 0; i < acc.n; i++) {
      const gain = (inUse(run.state.w, i, end) ? 1 : 0) - (inUse(b.cf, i, end) ? 1 : 0);
      if (acc.female[i]) { bw += gain; w++; } else { bm += gain; m++; }
    }
    let visits = 0, sup = 0, supA = 0, flags = 0;
    for (const s of run.stats) { visits += s.visit.visits; sup += s.privacy.suppressedCells; supA += s.privacy.suppressedAccounts; flags += s.score.counts[2]; }
    const bonusPaid = run.ledger.filter((e) => e.status !== 'held').length * p.bonus;
    const brought = Math.max(1, bw + bm);
    // cost model (team calculation): pilot engineering + cloud + evaluation, spread over accounts, plus bonuses
    // pilot fixed cost (₹72 L + ₹15 L + ₹25 L) shared over 240 agent areas; this district has 40
    const fixed = (factNum('pilot_cost', 1) + factNum('pilot_cost', 2) + factNum('pilot_cost', 3)) * 1e5 * (b.d.agents.length / factNum('pilot_power', 0)) * (acc.n / 60000);
    const costPerAccount = (fixed + bonusPaid) / brought;
    // risk metrics at this threshold, on the test month
    const { precision, recall, f2 } = thresholdMetrics(b, p.tier, p.threshold);
    const inUseSetu: number[] = [], inUseCf: number[] = [];
    for (let mm = HISTORY_MONTHS; mm <= M; mm++) {
      let a = 0, c = 0;
      for (let i = 0; i < acc.n; i += 2) { if (inUse(run.state.w, i, mm)) a++; if (inUse(b.cf, i, mm)) c++; }
      inUseSetu.push(a / (acc.n / 2)); inUseCf.push(c / (acc.n / 2));
    }
    return {
      params: p, broughtIntoUse: bw + bm, broughtWomen: bw, broughtMen: bm,
      fairness: m && w ? bw / w / (bm / m) : 0,
      costPerAccount, bonusPaid, visits, suppressedCells: Math.round(sup / run.stats.length), suppressedAccounts: Math.round(supA / run.stats.length), flaggedPerMonth: Math.round(flags / run.stats.length),
      causeAcc: causeModels.result.causeAcc, precision, recall, f2, inUseSetu, inUseCf, elapsedMs: performance.now() - t0,
    };
  },

  power(o: { areas: number; arms: number; m: number; p: number; icc: number }) {
    return powerMde(o);
  },
};

function thresholdMetrics(b: Bundle, tier: Tier, thr: number) {
  // recompute on the test month using the stored test scores
  const key = `${tier}`;
  let cache = testCache.get(key);
  if (!cache) {
    const ids: number[] = [];
    for (let i = 0; i < b.acc.n; i++) if (b.prep.elig24[i]) ids.push(i);
    const X = new Float32Array(ids.length * NF);
    ids.forEach((id, j) => X.set(b.prep.X24.subarray(id * NF, id * NF + NF), j * NF));
    const { gbtPredict } = gbtMod;
    const s = gbtPredict(b.tiers[tier].risk, X, ids.length);
    cache = { s, y: Uint8Array.from(ids.map((i) => b.prep.y24[i])) };
    testCache.set(key, cache);
  }
  return f2Mod.f2At(cache.s, cache.y, thr);
}
const testCache = new Map<string, { s: Float32Array; y: Uint8Array }>();
import * as gbtMod from './gbt';
import * as f2Mod from './metrics';

const riskOrder = new Map<number, Int32Array>();
function sortedByRisk(mo: number): Int32Array {
  let o = riskOrder.get(mo);
  if (o) return o;
  const st = B!.setu.state;
  const n = B!.acc.n;
  const idx = Array.from({ length: n }, (_, i) => i);
  idx.sort((a, b) => st.riskHist[b * LIVE_MONTHS + mo] - st.riskHist[a * LIVE_MONTHS + mo]);
  o = Int32Array.from(idx);
  riskOrder.set(mo, o);
  return o;
}

export type SimApi = typeof api;
