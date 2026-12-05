// Setu's monthly cycle as explicit stages, each a pure-ish function with typed input/output,
// plus the 18-month runs: with Setu, without Setu (counterfactual) and the 3-arm pilot.
import { HISTORY_MONTHS, LIVE_MONTHS } from '../config';
import { Accounts, World, M, HEALTHY, NEVER, cloneWorld, simulateAccount, inUse, isInoperative } from './accounts';
import { ASSUMPTIONS as A, CAUSES, Cause, CAUSE_FIX, CAUSE_INDEX } from './assumptions';
import { District } from './district';
import { NF, Tier, featurize, TIER_COLS } from './features';
import { gbtPredict } from './gbt';
import { hrand } from './hash';
import { Softmax, softmaxPredict, trainSoftmax } from './logreg';
import { DN_CODE, quietAt, trueCauseLabel } from './model';
import { hashStr } from './prng';

export type Band = 0 | 1 | 2; // 0 Low, 1 Watch, 2 High
export type Owner = 'agent' | 'shg' | 'branch' | 'none';
export const OWNER_CODE: Record<Owner, number> = { none: 0, agent: 1, shg: 2, branch: 3 };

export interface Policy {
  threshold: number;
  capacity: number;
  bonus: number;
  shgShare: number; // share of SHG sakhis active
  k: number;
  tier: Tier;
  retrain: boolean;
  arms: Uint8Array | null; // per agent area: 0 comparison, 1 Setu via agent, 2 Setu via SHG. null = Setu everywhere
}

// ---------- stage types ----------
export interface ExtractOut { month: number; rows: number; dataThrough: number }
export interface FeatureOut { X: Float32Array; rows: number; cols: number }
export interface ScoreOut { risk: Float32Array; band: Uint8Array; counts: [number, number, number] }
export interface ExplainOut { cause: Int8Array; byCause: number[] }
export interface CodedFlag { codedId: string; villageCode: string; cause: Cause; riskBand: 'High' | 'Watch' }
export interface PrivacyOut { flagged: Int32Array; released: Uint8Array; cells: number; suppressedCells: number; suppressedAccounts: number; releasedCount: number; sample: CodedFlag[] }
export interface CrossOut { flags: number; bytes: number; fieldsRemoved: string[] }
export interface Visit { i: number; owner: Owner; ownerId: number; cause: number; priority: number; success: boolean; matched: boolean; fake: boolean }
export interface RouteOut { visits: Visit[]; byOwner: Record<Owner, number>; agentLoad: Uint16Array; reseedPrompts: number; noAction: number; overCapacity: number }
export interface VisitOut { visits: number; success: number; matched: number; matchedSuccess: number; mismatched: number; mismatchedSuccess: number; reseeded: number; duplicates: number; outreach: number }
export interface MeasureOut { inUse: number; inUseWomen: number; inUseMen: number; inoperative: number; women: number; men: number }
export interface LedgerEntry { month: number; agent: number; i: number; amount: number; status: 'released' | 'held' | 'back-check passed' }
export interface PayOut { released: number; held: number; backChecks: number; flaggedAgents: number[]; entries: LedgerEntry[] }
export interface ScoreRow { bank: 'PSB' | 'RRB'; block: number; gender: 'Women' | 'Men'; base: number; now: number; naag: number; series: number[] }
export interface RetrainOut { labels: number; causeAcc: number }

export interface MonthStats {
  month: number;
  extract: ExtractOut;
  score: { counts: [number, number, number] };
  explain: { byCause: number[] };
  privacy: Omit<PrivacyOut, 'flagged' | 'released'>;
  cross: CrossOut;
  route: Omit<RouteOut, 'visits' | 'agentLoad'> & { agentLoad: number[] };
  visit: VisitOut;
  measure: MeasureOut;
  pay: Omit<PayOut, 'entries'>;
  retrain: RetrainOut;
  timings: number[];
}

// ---------- the stages ----------
export function extract(month: number, acc: Accounts): ExtractOut {
  return { month, rows: acc.n, dataThrough: month - 1 };
}

export function featurizeStage(acc: Accounts, w: World, d: District, month: number): FeatureOut {
  const { X, rows } = featurize(acc, w, d, month - 1);
  return { X, rows, cols: NF };
}

export function score(models: { risk: import('./gbt').GbtModel }, f: FeatureOut, threshold: number): ScoreOut {
  const risk = gbtPredict(models.risk, f.X, f.rows);
  const band = new Uint8Array(f.rows);
  const counts: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < f.rows; i++) {
    const b = risk[i] >= threshold ? 2 : risk[i] >= threshold / 2 ? 1 : 0;
    band[i] = b;
    counts[b]++;
  }
  return { risk, band, counts };
}

export function explain(cause: Softmax, f: FeatureOut, s: ScoreOut): ExplainOut {
  const out = new Int8Array(f.rows).fill(-1);
  const by = new Array(6).fill(0);
  for (let i = 0; i < f.rows; i++) {
    if (s.band[i] !== 2) continue;
    const c = softmaxPredict(cause, f.X, i);
    out[i] = c;
    by[c]++;
  }
  return { cause: out, byCause: by };
}

/** Salted, monthly-rotating coded ID. Raw IDs never leave the bank. */
export function codedId(seed: number, i: number, month: number): string {
  const h = hashStr(`setu:${seed}:${month}:${i}`);
  return 'F' + h.toString(36).toUpperCase().padStart(7, '0');
}

export function privacyGate(acc: Accounts, d: District, seed: number, month: number, s: ScoreOut, e: ExplainOut, k: number): PrivacyOut {
  const flaggedList: number[] = [];
  const cellCount = new Map<number, number>();
  for (let i = 0; i < acc.n; i++) {
    if (s.band[i] !== 2) continue;
    flaggedList.push(i);
    const key = acc.village[i] * 8 + e.cause[i];
    cellCount.set(key, (cellCount.get(key) ?? 0) + 1);
  }
  let suppressedCells = 0, suppressedAccounts = 0;
  for (const [, c] of cellCount) if (c < k) { suppressedCells++; suppressedAccounts += c; }
  const flagged = Int32Array.from(flaggedList);
  const released = new Uint8Array(flagged.length);
  const sample: CodedFlag[] = [];
  flagged.forEach((i, j) => {
    const ok = (cellCount.get(acc.village[i] * 8 + e.cause[i]) ?? 0) >= k;
    released[j] = ok ? 1 : 0;
    if (ok && sample.length < 8 && j % 97 === 3) sample.push({ codedId: codedId(seed, i, month), villageCode: d.villages[acc.village[i]].code, cause: CAUSES[e.cause[i]], riskBand: 'High' });
  });
  return { flagged, released, cells: cellCount.size, suppressedCells, suppressedAccounts, releasedCount: flagged.length - suppressedAccounts, sample };
}

export function crossBoundary(p: PrivacyOut): CrossOut {
  return { flags: p.releasedCount, bytes: p.releasedCount * 52, fieldsRemoved: ['name', 'account number', 'Aadhaar', 'phone', 'balance', 'transactions', 'address'] };
}

// ---------- run state ----------
export interface RunState {
  w: World;
  lastVisit: Int16Array;
  visitCount: Uint8Array;
  servedBy: Int16Array;
  paid: Uint8Array;
  reactivatedAt: Int16Array;
  duplicate: Uint8Array;
  riskLive: Float32Array; // risk at go-live (month 25)
  bandLive: Uint8Array;
  causeLive: Int8Array;
  ownerLive: Uint8Array;
  visitMonth: Int16Array; // first visit month
  visitOwner: Uint8Array;
  visitSuccess: Uint8Array;
  riskHist: Float32Array; // n × LIVE_MONTHS
  causeHist: Int8Array;
  labelX: Float32Array[];
  labelY: number[];
  causeModel: Softmax;
  stage0: { rows: number[]; labels: number[]; X: Float32Array; refX?: Float32Array };
  flaggedAgents: Set<number>;
}

const FIX_WORKS: number[][] = (() => {
  // [predicted cause][true cause] → success probability multiplier relative to a match
  const m = Array.from({ length: 7 }, () => new Array(7).fill(A.mismatchSuccess.value / A.matchSuccess.value));
  for (let c = 0; c < 6; c++) m[c][c] = 1;
  const FP = 0, NP = 1, AG = 4;
  m[FP][NP] = 0.65; // card + PIN also gets round the OTP problem
  m[NP][FP] = 0.65; // card + PIN also works when fingerprints fail
  m[AG][FP] = 0.35;
  m[AG][NP] = 0.35;
  return m;
})();

export function effort(bonus: number) {
  return 0.75 + 0.25 * (1 - Math.exp(-bonus / A.bonusEffort.value));
}

export interface RunOutput {
  stats: MonthStats[];
  state: RunState;
  ledger: LedgerEntry[];
  visitsByMonth: Visit[][];
  causeAccCurve: number[];
}

export function runSetu(acc: Accounts, d: District, base: World, models: { risk: import('./gbt').GbtModel; cause: Softmax; stage0: { rows: number[]; labels: number[]; X: Float32Array; refX?: Float32Array } }, policy: Policy, seed: number, evalSet: { X: Float32Array; rows: number[]; y: number[] }, onMonth?: (m: number) => void): RunOutput {
  const n = acc.n;
  const st: RunState = {
    w: cloneWorld(base),
    lastVisit: new Int16Array(n).fill(-99),
    visitCount: new Uint8Array(n),
    servedBy: new Int16Array(n).fill(-1),
    paid: new Uint8Array(n),
    reactivatedAt: new Int16Array(n).fill(NEVER),
    duplicate: new Uint8Array(n),
    riskLive: new Float32Array(n),
    bandLive: new Uint8Array(n),
    causeLive: new Int8Array(n).fill(-1),
    ownerLive: new Uint8Array(n),
    visitMonth: new Int16Array(n).fill(NEVER),
    visitOwner: new Uint8Array(n),
    visitSuccess: new Uint8Array(n),
    riskHist: new Float32Array(n * LIVE_MONTHS),
    causeHist: new Int8Array(n * LIVE_MONTHS).fill(-1),
    labelX: [],
    labelY: [],
    causeModel: models.cause,
    stage0: models.stage0,
    flaggedAgents: new Set(),
  };
  const stats: MonthStats[] = [];
  const ledger: LedgerEntry[] = [];
  const visitsByMonth: Visit[][] = [];
  const causeAccCurve: number[] = [];
  for (let month = HISTORY_MONTHS + 1; month <= HISTORY_MONTHS + LIVE_MONTHS; month++) {
    const tm = performance.now();
    const r = runMonth(acc, d, st, models, policy, seed, month, evalSet, ledger);
    stats.push(r.stats);
    visitsByMonth.push(r.visits);
    causeAccCurve.push(r.stats.retrain.causeAcc);
    r.stats.timings.push(performance.now() - tm);
    onMonth?.(month);
  }
  return { stats, state: st, ledger, visitsByMonth, causeAccCurve };
}

/** Fixed-stride sample of accounts quiet this month, with their true cause. */
function currentEval(acc: Accounts, f: FeatureOut): { ids: number[]; y: number[] } {
  const ids: number[] = [], y: number[] = [];
  for (let i = 0; i < acc.n && ids.length < 4000; i += 3) if (quietAt(f.X, i)) { ids.push(i); y.push(trueCauseLabel(acc, i)); }
  return { ids, y };
}
function accOn(m: Softmax, X: Float32Array, ev: { ids: number[]; y: number[] }) {
  let ok = 0;
  ev.ids.forEach((i, j) => { if (softmaxPredict(m, X, i) === ev.y[j]) ok++; });
  return ev.ids.length ? ok / ev.ids.length : 0;
}

function evalAcc(m: Softmax, ev: { X: Float32Array; rows: number[]; y: number[] }) {
  let ok = 0;
  ev.rows.forEach((_, j) => { if (softmaxPredict(m, ev.X, j) === ev.y[j]) ok++; });
  return ev.rows.length ? ok / ev.rows.length : 0;
}

export function runMonth(acc: Accounts, d: District, st: RunState, models: { risk: import('./gbt').GbtModel; cause: Softmax }, policy: Policy, seed: number, month: number, evalSet: { X: Float32Array; rows: number[]; y: number[] }, ledger: LedgerEntry[]) {
  const T: number[] = [];
  let t0 = performance.now();
  const lap = () => { const t = performance.now(); T.push(t - t0); t0 = t; };
  const w = st.w;
  const n = acc.n;
  // 1 extract
  const ex = extract(month, acc); lap();
  // 2 featurize
  const f = featurizeStage(acc, w, d, month); lap();
  // 3 score
  const sc = score(models, f, policy.threshold); lap();
  // 4 explain
  const exn = explain(st.causeModel, f, sc); lap();
  // 5 privacy gate
  const pg = privacyGate(acc, d, seed, month, sc, exn, policy.k); lap();
  // 6 cross boundary
  const cb = crossBoundary(pg); lap();
  // 7 route
  const rt = route(acc, d, st, policy, month, sc, exn, pg); lap();
  // 8 visit
  const vo = visit(acc, d, st, policy, seed, month, rt, f); lap();
  // 9 measure
  const me = measure(acc, w, month); lap();
  // 10 pay
  const pay = payStage(acc, d, st, seed, month, ledger); lap();
  // 11 scorecard is computed from the world on demand (see scorecard())
  lap();
  // 12 retrain: Stage 0 labels + every visit outcome so far, evaluated on accounts quiet this month
  const ev = currentEval(acc, f);
  let causeAcc = evalAcc(st.causeModel, evalSet);
  if (policy.retrain && st.labelY.length > 0) {
    const s0 = st.stage0;
    const L = st.labelY.length;
    const take = Math.min(L, 5000);
    const total = s0.rows.length + take + 8;
    const X = new Float32Array(total * NF);
    const rows: number[] = [], ys: number[] = [];
    s0.rows.forEach((i, j) => { X.set(s0.X.subarray(j * NF, j * NF + NF), j * NF); rows.push(j); ys.push(s0.labels[j]); });
    // keep the class mix of the random Stage 0 sample, so visit labels (which come
    // from accounts Setu chose to visit) fix confusions without skewing the priors
    const byClass: number[][] = Array.from({ length: 6 }, () => []);
    st.labelY.forEach((y, j) => byClass[y].push(j));
    const prior = new Array(6).fill(0);
    s0.labels.forEach((y) => prior[y]++);
    let q = s0.rows.length;
    for (let c = 0; c < 6; c++) {
      const want = Math.round((prior[c] / s0.labels.length) * take);
      const pool = byClass[c];
      for (let j = 0; j < want && pool.length; j++) {
        const src = pool[j % pool.length];
        if (j >= pool.length) break;
        X.set(st.labelX[src], q * NF);
        rows.push(q);
        ys.push(c);
        q++;
      }
    }
    st.causeModel = trainSoftmax(X, NF, rows, ys, TIER_COLS[policy.tier], 6, { iters: 40, lr: 0.03, l2: 1e-3, init: st.causeModel });
    causeAcc = evalAcc(st.causeModel, evalSet);
  }
  void ev;
  lap();

  const mo = month - HISTORY_MONTHS - 1;
  for (let i = 0; i < acc.n; i++) { st.riskHist[i * LIVE_MONTHS + mo] = sc.risk[i]; st.causeHist[i * LIVE_MONTHS + mo] = exn.cause[i]; }
  if (month === HISTORY_MONTHS + 1) {
    st.riskLive.set(sc.risk);
    st.bandLive.set(sc.band);
    st.causeLive.set(exn.cause);
  }
  const stats: MonthStats = {
    month,
    extract: ex,
    score: { counts: sc.counts },
    explain: { byCause: exn.byCause },
    privacy: { cells: pg.cells, suppressedCells: pg.suppressedCells, suppressedAccounts: pg.suppressedAccounts, releasedCount: pg.releasedCount, sample: pg.sample },
    cross: cb,
    route: { byOwner: rt.byOwner, reseedPrompts: rt.reseedPrompts, noAction: rt.noAction, overCapacity: rt.overCapacity, agentLoad: Array.from(rt.agentLoad) },
    visit: vo,
    measure: me,
    pay: { released: pay.released, held: pay.held, backChecks: pay.backChecks, flaggedAgents: pay.flaggedAgents },
    retrain: { labels: st.labelY.length, causeAcc },
    timings: T,
  };
  void n;
  return { stats, visits: rt.visits, features: f, score: sc, explain: exn, privacy: pg };
}

function armOf(policy: Policy, agent: number) {
  return policy.arms ? policy.arms[agent] : 3; // 3 = full Setu
}

export function route(acc: Accounts, d: District, st: RunState, policy: Policy, month: number, sc: ScoreOut, e: ExplainOut, pg: PrivacyOut): RouteOut {
  const cand: Visit[] = [];
  let reseed = 0, none = 0;
  const shgActive = (s: number) => (hashStr('shg' + s) % 1000) / 1000 < policy.shgShare;
  for (let j = 0; j < pg.flagged.length; j++) {
    const i = pg.flagged[j];
    const arm = armOf(policy, acc.agent[i]);
    if (arm === 0) continue; // comparison area: normal outreach only
    if (st.duplicate[i] || st.reactivatedAt[i] !== NEVER) continue;
    if (inUse(st.w, i, month - 1)) continue;
    if (month - st.lastVisit[i] < 4 || st.visitCount[i] >= 3) continue;
    const c = e.cause[i];
    const ag = d.agents[acc.agent[i]];
    const agentOk = ag.goneMonth === null || ag.goneMonth > month;
    const reachAgent = 1 / (1 + Math.hypot(acc.x[i] - ag.x, acc.y[i] - ag.y) / ag.radius);
    const s = acc.shg[i];
    const shgOk = s >= 0 && shgActive(s) && pg.released[j] === 1; // SHGs get coded flags via the state hub
    let owner: Owner = 'none';
    let ownerId = -1;
    let reach = 1;
    if (c === CAUSE_INDEX.moved) { reseed++; owner = 'branch'; ownerId = acc.block[i]; reach = 0; }
    else if (c === DN_CODE) { none++; continue; }
    else if (c === CAUSE_INDEX['agent-gone'] || (arm === 2 && shgOk)) {
      if (shgOk) { owner = 'shg'; ownerId = s; reach = 0.9; }
      else { owner = 'branch'; ownerId = acc.block[i]; reach = 0.5; }
    } else {
      if (agentOk) { owner = 'agent'; ownerId = acc.agent[i]; reach = reachAgent; }
      else if (shgOk) { owner = 'shg'; ownerId = s; reach = 0.8; }
      else { owner = 'branch'; ownerId = acc.block[i]; reach = 0.45; }
    }
    cand.push({ i, owner, ownerId, cause: c, priority: sc.risk[i] * (reach || 1), success: false, matched: false, fake: false });
  }
  cand.sort((a, b) => b.priority - a.priority);
  const agentLoad = new Uint16Array(d.agents.length);
  const shgLoad = new Uint16Array(d.shgs.length);
  const branchLoad = new Uint16Array(d.branches.length);
  const capA = Math.round(policy.capacity * effort(policy.bonus));
  const visits: Visit[] = [];
  const by: Record<Owner, number> = { agent: 0, shg: 0, branch: 0, none };
  let over = 0;
  for (const v of cand) {
    if (v.cause === CAUSE_INDEX.moved) { visits.push(v); by.branch++; continue; } // re-seed prompt, no visit
    if (v.owner === 'agent') { if (agentLoad[v.ownerId] >= capA) { over++; continue; } agentLoad[v.ownerId]++; }
    if (v.owner === 'shg') { if (shgLoad[v.ownerId] >= d.shgs[v.ownerId].sakhis * 12) { over++; continue; } shgLoad[v.ownerId]++; }
    if (v.owner === 'branch') { if (branchLoad[v.ownerId] >= 60) { over++; continue; } branchLoad[v.ownerId]++; }
    by[v.owner]++;
    visits.push(v);
  }
  return { visits, byOwner: by, agentLoad, reseedPrompts: reseed, noAction: none, overCapacity: over };
}

export function visit(acc: Accounts, d: District, st: RunState, policy: Policy, seed: number, month: number, rt: RouteOut, f: FeatureOut): VisitOut {
  const out: VisitOut = { visits: 0, success: 0, matched: 0, matchedSuccess: 0, mismatched: 0, mismatchedSuccess: 0, reseeded: 0, duplicates: 0, outreach: 0 };
  const eff = effort(policy.bonus);
  for (const v of rt.visits) {
    const i = v.i;
    const truth = acc.cause[i];
    const u = hrand(seed, i, month, 501);
    if (v.cause === CAUSE_INDEX.moved) {
      // re-seed prompt at the next branch contact
      if (hrand(seed, i, month, 502) >= A.movedContact.value) continue;
      if (truth === CAUSE_INDEX.moved) {
        if (u < A.movedReseed.value) {
          simulateAccount(acc, st.w, i, month, { month, kind: 'reseed', salt: 1 + st.visitCount[i] });
          st.reactivatedAt[i] = month; out.reseeded++;
          v.success = true;
        } else { st.duplicate[i] = 1; out.duplicates++; }
        v.matched = true;
      }
      st.lastVisit[i] = month;
      st.visitCount[i]++;
      continue;
    }
    out.visits++;
    st.lastVisit[i] = month;
    st.visitCount[i]++;
    if (st.visitMonth[i] === NEVER) { st.visitMonth[i] = month; st.visitOwner[i] = OWNER_CODE[v.owner]; }
    const tCode = truth === HEALTHY ? -1 : truth;
    const matched = tCode === v.cause;
    v.matched = matched;
    if (matched) out.matched++; else out.mismatched++;
    // a healthy account that is already active needs nothing
    const quietNow = !inUse(st.w, i, month - 1);
    const mult = tCode < 0 ? 0 : FIX_WORKS[v.cause][tCode];
    const channel = v.owner === 'shg' ? 0.92 : v.owner === 'branch' ? 0.8 : 1;
    const consent = v.cause === CAUSE_INDEX['scheme-ended'] ? A.overdraftConsent.value + 0.3 : 1; // overdraft only with her consent
    const p = A.matchSuccess.value * mult * eff * channel * consent;
    const ok = quietNow && tCode >= 0 && u < p;
    const agent = v.owner === 'agent' ? d.agents[v.ownerId] : null;
    if (ok) {
      simulateAccount(acc, st.w, i, month, { month, kind: 'fix', salt: 1 + st.visitCount[i] });
      st.reactivatedAt[i] = month;
      out.success++;
      if (matched) out.matchedSuccess++; else out.mismatchedSuccess++;
      v.success = true;
      if (v.owner === 'agent' || v.owner === 'shg') st.servedBy[i] = v.owner === 'agent' ? v.ownerId : 100 + v.ownerId;
    } else if (agent?.gaming && quietNow && hrand(seed, i, month, 503) < 0.6) {
      // a gaming agent fakes activity to claim the bonus
      simulateAccount(acc, st.w, i, month, { month, kind: 'fake', salt: 7 });
      st.reactivatedAt[i] = month;
      st.servedBy[i] = v.ownerId;
      v.fake = true;
    }
    if (ok || v.fake) st.visitSuccess[i] = 1;
    // visit outcome becomes a label (agent records the real reason, with noise)
    const refQ = st.stage0.refX ? quietAt(st.stage0.refX, i) : quietAt(f.X, i);
    if (refQ && st.visitCount[i] === 1) {
      let lab = trueCauseLabel(acc, i);
      if (hrand(seed, i, month, 504) < A.labelNoise.value) lab = (lab + 1 + Math.floor(hrand(seed, i, month, 505) * 5)) % 6;
      const ref = st.stage0.refX;
      st.labelX.push(ref ? ref.slice(i * NF, i * NF + NF) : f.X.slice(i * NF, i * NF + NF));
      st.labelY.push(lab);
    }
  }
  out.outreach = applyOutreach(acc, st.w, seed, month, st.reactivatedAt);
  return out;
}

/** Normal outreach exists in both worlds: a small monthly chance a quiet account comes back. */
export function applyOutreach(acc: Accounts, w: World, seed: number, month: number, reactivatedAt: Int16Array): number {
  let c = 0;
  for (let i = 0; i < acc.n; i++) {
    if (reactivatedAt[i] !== NEVER) continue;
    if (hrand(seed, i, month, 700) >= A.normalOutreach.value) continue;
    if (inUse(w, i, month - 1)) continue;
    if (acc.cause[i] === HEALTHY || acc.cause[i] === CAUSE_INDEX['doesnt-need']) continue;
    simulateAccount(acc, w, i, month, { month, kind: 'outreach', salt: 3 });
    reactivatedAt[i] = month;
    c++;
  }
  return c;
}

export function measure(acc: Accounts, w: World, month: number): MeasureOut {
  const o: MeasureOut = { inUse: 0, inUseWomen: 0, inUseMen: 0, inoperative: 0, women: 0, men: 0 };
  for (let i = 0; i < acc.n; i++) {
    const f = acc.female[i];
    f ? o.women++ : o.men++;
    if (inUse(w, i, month)) { o.inUse++; f ? o.inUseWomen++ : o.inUseMen++; }
    if (isInoperative(acc, w, i, month)) o.inoperative++;
  }
  return o;
}

export function payStage(acc: Accounts, d: District, st: RunState, seed: number, month: number, ledger: LedgerEntry[]): PayOut {
  const out: PayOut = { released: 0, held: 0, backChecks: 0, flaggedAgents: [], entries: [] };
  // suspicious pattern: many tiny same-day self transactions among an agent's served accounts
  const served = new Uint16Array(d.agents.length), tinyCnt = new Uint16Array(d.agents.length);
  for (let i = 0; i < acc.n; i++) {
    const a = st.servedBy[i];
    if (a < 0 || a >= 100) continue;
    // among this agent's served accounts that show any own activity this month
    if (st.w.self[i * M + month - 1] === 0) continue;
    served[a]++;
    if (st.w.tiny[i * M + month - 1] > 0) tinyCnt[a]++;
  }
  for (let a = 0; a < d.agents.length; a++) if (served[a] >= 4 && tinyCnt[a] / served[a] > 0.25) st.flaggedAgents.add(a);
  out.flaggedAgents = [...st.flaggedAgents];
  for (let i = 0; i < acc.n; i++) {
    const a = st.servedBy[i];
    if (a < 0 || st.paid[i]) continue;
    if (!inUse(st.w, i, month)) continue;
    st.paid[i] = 1;
    const agent = a < 100 ? a : -1;
    let status: LedgerEntry['status'] = 'released';
    if (agent >= 0 && st.flaggedAgents.has(agent)) status = 'held';
    else if (hrand(seed, i, month, 800) < 0.05) { status = 'back-check passed'; out.backChecks++; }
    if (status === 'held') out.held++; else out.released++;
    const e: LedgerEntry = { month, agent: a, i, amount: 100, status };
    out.entries.push(e);
    ledger.push(e);
  }
  return out;
}

export function scorecard(acc: Accounts, w: World, fromMonth: number, toMonth: number): ScoreRow[] {
  const rows: ScoreRow[] = [];
  const key = (bank: number, block: number, fem: number) => (bank * 4 + block) * 2 + fem;
  const nKeys = 16;
  const series: number[][] = Array.from({ length: nKeys }, () => new Array(toMonth - fromMonth + 1).fill(0));
  for (let i = 0; i < acc.n; i++) {
    const k = key(acc.bank[i], acc.block[i], acc.female[i]);
    for (let m = fromMonth; m <= toMonth; m++) if (inUse(w, i, m)) series[k][m - fromMonth]++;
  }
  for (let bank = 0; bank < 2; bank++)
    for (let block = 0; block < 4; block++)
      for (let fem = 1; fem >= 0; fem--) {
        const s = series[key(bank, block, fem)];
        rows.push({ bank: bank ? 'RRB' : 'PSB', block, gender: fem ? 'Women' : 'Men', base: s[0], now: s[s.length - 1], naag: s[s.length - 1] - s[0], series: s.map((x) => x - s[0]) });
      }
  return rows;
}

export function counterfactual(acc: Accounts, base: World, seed: number): World {
  const w = cloneWorld(base);
  const re = new Int16Array(acc.n).fill(NEVER);
  for (let month = HISTORY_MONTHS + 1; month <= M; month++) applyOutreach(acc, w, seed, month, re);
  return w;
}

export const FIX_OF = (c: number) => CAUSE_FIX[CAUSES[c]];
