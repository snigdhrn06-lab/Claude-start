// Risk model (GBT) + cause model (softmax), the five design tests, tier toggles.
import { Accounts, World, M, HEALTHY, isInoperative } from './accounts';
import { ASSUMPTIONS as A, CAUSES } from './assumptions';
import { District } from './district';
import { FEATURES, NF, TIER_COLS, Tier, featurize, goesQuiet } from './features';
import { GbtModel, trainGbt, gbtMargin, fitPlatt, gbtPredict } from './gbt';
import { Softmax, trainSoftmax, softmaxPredict } from './logreg';
import { rocAuc, rocCurve, bestF2Threshold, f2At, ece, recall } from './metrics';
import { stream } from './prng';

export const TRAIN_MONTH = 12;
export const TEST_MONTH = 24;
export const DN_CODE = 5;

export interface TierResult {
  tier: Tier;
  auc: number;
  threshold: number;
  f2: number;
  precision: number;
  recall: number;
  ece: number;
  diagram: { bin: number; predicted: number; observed: number; count: number }[];
  recallWomen: number;
  recallMen: number;
  recallRatio: number;
  causeAcc: number;
  causeConfusion: number[][]; // [true][pred]
  roc: [number, number][];
  importances: { key: string; label: string; gain: number }[];
  hist: { bins: number[]; posBins: number[] }; // risk-score histogram on the test month
  nTrain: number;
  nTest: number;
  nLabels: number;
}

export const TESTS = [
  { id: 'auc', name: 'ROC-AUC', rule: '≥ 0.80', pass: (r: TierResult) => r.auc >= 0.8, value: (r: TierResult) => r.auc.toFixed(3) },
  { id: 'f2', name: 'F2 at threshold', rule: '≥ 0.60', pass: (r: TierResult) => r.f2 >= 0.6, value: (r: TierResult) => r.f2.toFixed(3) },
  { id: 'ece', name: 'Calibration error', rule: '≤ 0.03', pass: (r: TierResult) => r.ece <= 0.03, value: (r: TierResult) => r.ece.toFixed(3) },
  { id: 'fair', name: 'Women / men recall', rule: '0.9 to 1.1', pass: (r: TierResult) => r.recallRatio >= 0.9 && r.recallRatio <= 1.1, value: (r: TierResult) => r.recallRatio.toFixed(2) },
  { id: 'cause', name: 'Cause accuracy', rule: '≥ 70%', pass: (r: TierResult) => r.causeAcc >= 0.7, value: (r: TierResult) => (r.causeAcc * 100).toFixed(1) + '%' },
] as const;

export interface Models { tier: Tier; risk: GbtModel; cause: Softmax; result: TierResult; stage0: { rows: number[]; labels: number[]; X: Float32Array; refX?: Float32Array } }

/** Quiet = no self-initiated transaction in the last 6 months (includes inoperative). */
export function quietAt(X: Float32Array, row: number) {
  return X[row * NF] >= 6;
}

export function trueCauseLabel(acc: Accounts, i: number): number {
  const c = acc.cause[i];
  return c === HEALTHY ? DN_CODE : c;
}

export interface Stage0 { rows: number[]; labels: number[] }

export function stage0Labels(acc: Accounts, X24: Float32Array, seed: number, share: number): Stage0 {
  const r = stream(seed, 'stage0');
  const rows: number[] = [], labels: number[] = [];
  for (let i = 0; i < acc.n; i++) {
    if (!quietAt(X24, i)) continue;
    if (r() >= share) continue;
    let lab = trueCauseLabel(acc, i);
    if (r() < A.labelNoise.value) lab = (lab + 1 + Math.floor(r() * 5)) % 6;
    rows.push(i);
    labels.push(lab);
  }
  return { rows, labels };
}

export interface Prepared {
  X12: Float32Array;
  X24: Float32Array;
  y12: Uint8Array;
  y24: Uint8Array;
  elig12: Uint8Array;
  elig24: Uint8Array;
}

export function prepare(acc: Accounts, nat: World, d: District): Prepared {
  const X12 = featurize(acc, nat, d, TRAIN_MONTH).X;
  const X24 = featurize(acc, nat, d, TEST_MONTH).X;
  const y12 = new Uint8Array(acc.n), y24 = new Uint8Array(acc.n), e12 = new Uint8Array(acc.n), e24 = new Uint8Array(acc.n);
  for (let i = 0; i < acc.n; i++) {
    e12[i] = isInoperative(acc, nat, i, TRAIN_MONTH) ? 0 : 1;
    e24[i] = isInoperative(acc, nat, i, TEST_MONTH) ? 0 : 1;
    y12[i] = goesQuiet(nat, i, TRAIN_MONTH);
    y24[i] = goesQuiet(nat, i, TEST_MONTH);
  }
  return { X12, X24, y12, y24, elig12: e12, elig24: e24 };
}

export function trainTier(acc: Accounts, prep: Prepared, seed: number, tier: Tier, opts: { stage0Share?: number; extraLabels?: Stage0 } = {}): Models {
  const cols = TIER_COLS[tier];
  const r = stream(seed, 'train-split');
  // training rows from month 12, eligible (not yet inoperative), subsampled
  const all: number[] = [];
  for (let i = 0; i < acc.n; i++) if (prep.elig12[i]) all.push(i);
  const take = Math.min(all.length, 16000);
  const chosen: number[] = [];
  for (let k = 0; k < all.length && chosen.length < take; k++) if (r() < take / all.length + 0.02) chosen.push(all[k]);
  const nTr = Math.floor(chosen.length * 0.75);
  const pack = (ids: number[], X: Float32Array, y: Uint8Array) => {
    const out = new Float32Array(ids.length * NF);
    const yy = new Uint8Array(ids.length);
    ids.forEach((id, j) => { out.set(X.subarray(id * NF, id * NF + NF), j * NF); yy[j] = y[id]; });
    return { X: out, y: yy };
  };
  const tr = pack(chosen.slice(0, nTr), prep.X12, prep.y12);
  const va = pack(chosen.slice(nTr), prep.X12, prep.y12);
  const risk = trainGbt(tr.X, NF, tr.y, cols);
  const vm = new Float32Array(va.y.length);
  for (let j = 0; j < vm.length; j++) vm[j] = gbtMargin(risk, va.X, j);
  risk.platt = fitPlatt(vm, va.y);
  const vScores = gbtPredict(risk, va.X, va.y.length);
  const threshold = bestF2Threshold(vScores, va.y);

  // test: month 24, labels from months 25-36 of the world without Setu
  const testIds: number[] = [];
  for (let i = 0; i < acc.n; i++) if (prep.elig24[i]) testIds.push(i);
  const te = pack(testIds, prep.X24, prep.y24);
  const scores = gbtPredict(risk, te.X, te.y.length);
  const fem = new Uint8Array(testIds.length), male = new Uint8Array(testIds.length);
  testIds.forEach((id, j) => { fem[j] = acc.female[id]; male[j] = 1 - acc.female[id]; });
  const f2 = f2At(scores, te.y, threshold);
  const cal = ece(scores, te.y, 10);
  const rw = recall(scores, te.y, threshold, fem), rm = recall(scores, te.y, threshold, male);
  const bins = new Array(40).fill(0), posBins = new Array(40).fill(0);
  for (let j = 0; j < scores.length; j++) {
    const b = Math.min(39, Math.floor(scores[j] * 40));
    bins[b]++;
    if (te.y[j]) posBins[b]++;
  }

  // cause model from Stage 0 labels (+ any labels from visits)
  const s0 = stage0Labels(acc, prep.X24, seed, opts.stage0Share ?? A.stage0Share.value);
  const rows = [...s0.rows, ...(opts.extraLabels?.rows ?? [])];
  const labels = [...s0.labels, ...(opts.extraLabels?.labels ?? [])];
  const cause = trainSoftmax(prep.X24, NF, rows, labels, cols, 6, { iters: 250, lr: 0.05, l2: 1e-3 });
  const inTrain = new Set(rows);
  const conf = Array.from({ length: 6 }, () => new Array(6).fill(0));
  let ok = 0, tot = 0;
  for (let i = 0; i < acc.n; i++) {
    if (!quietAt(prep.X24, i) || inTrain.has(i)) continue;
    const t = trueCauseLabel(acc, i);
    const p = softmaxPredict(cause, prep.X24, i);
    conf[t][p]++;
    if (t === p) ok++;
    tot++;
  }
  const importances = cols
    .map((c, j) => ({ key: FEATURES[c].key, label: FEATURES[c].label, gain: risk.gain[j] }))
    .sort((a, b) => b.gain - a.gain);
  const gsum = importances.reduce((s, x) => s + x.gain, 0) || 1;
  importances.forEach((x) => (x.gain /= gsum));

  const result: TierResult = {
    tier,
    auc: rocAuc(scores, te.y),
    threshold,
    f2: f2.f2,
    precision: f2.precision,
    recall: f2.recall,
    ece: cal.ece,
    diagram: cal.diagram,
    recallWomen: rw,
    recallMen: rm,
    recallRatio: rm ? rw / rm : 0,
    causeAcc: tot ? ok / tot : 0,
    causeConfusion: conf,
    roc: rocCurve(scores, te.y, 50),
    importances,
    hist: { bins, posBins },
    nTrain: tr.y.length,
    nTest: te.y.length,
    nLabels: rows.length,
  };
  const s0X = new Float32Array(s0.rows.length * NF);
  s0.rows.forEach((i, j) => s0X.set(prep.X24.subarray(i * NF, i * NF + NF), j * NF));
  return { tier, risk, cause, result, stage0: { rows: s0.rows, labels: s0.labels, X: s0X, refX: prep.X24 } };
}

export const CAUSE_KEYS = CAUSES;
export { M };
