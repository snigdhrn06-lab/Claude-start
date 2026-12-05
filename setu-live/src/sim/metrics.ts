// Model evaluation maths. Tested against hand-computed examples.

/** ROC-AUC via the rank-sum (Mann-Whitney) formula, ties counted as half. */
export function rocAuc(scores: ArrayLike<number>, labels: ArrayLike<number>): number {
  const n = scores.length;
  const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => scores[a] - scores[b]);
  let rankSum = 0;
  let pos = 0;
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && scores[idx[j + 1]] === scores[idx[i]]) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) if (labels[idx[k]]) { rankSum += avg; pos++; }
    i = j + 1;
  }
  const neg = n - pos;
  if (!pos || !neg) return 0.5;
  return (rankSum - (pos * (pos + 1)) / 2) / (pos * neg);
}

export function rocCurve(scores: ArrayLike<number>, labels: ArrayLike<number>, points = 60): [number, number][] {
  const out: [number, number][] = [];
  let P = 0, N = 0;
  for (let i = 0; i < labels.length; i++) labels[i] ? P++ : N++;
  for (let k = 0; k <= points; k++) {
    const thr = 1 - k / points;
    let tp = 0, fp = 0;
    for (let i = 0; i < scores.length; i++) if (scores[i] >= thr) labels[i] ? tp++ : fp++;
    out.push([N ? fp / N : 0, P ? tp / P : 0]);
  }
  return out;
}

export function confusion(scores: ArrayLike<number>, labels: ArrayLike<number>, thr: number) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (let i = 0; i < scores.length; i++) {
    const p = scores[i] >= thr;
    if (p && labels[i]) tp++;
    else if (p) fp++;
    else if (labels[i]) fn++;
    else tn++;
  }
  return { tp, fp, fn, tn };
}

export function fBeta(precision: number, recall: number, beta = 2): number {
  const b2 = beta * beta;
  const d = b2 * precision + recall;
  return d === 0 ? 0 : ((1 + b2) * precision * recall) / d;
}

export function f2At(scores: ArrayLike<number>, labels: ArrayLike<number>, thr: number) {
  const c = confusion(scores, labels, thr);
  const precision = c.tp + c.fp ? c.tp / (c.tp + c.fp) : 0;
  const recall = c.tp + c.fn ? c.tp / (c.tp + c.fn) : 0;
  return { precision, recall, f2: fBeta(precision, recall, 2), ...c };
}

export function bestF2Threshold(scores: ArrayLike<number>, labels: ArrayLike<number>): number {
  let best = 0.5, bf = -1;
  for (let t = 0.05; t <= 0.95; t += 0.01) {
    const f = f2At(scores, labels, t).f2;
    if (f > bf) { bf = f; best = t; }
  }
  return Math.round(best * 100) / 100;
}

/** Expected calibration error, equal-width bins. Also returns the reliability diagram. */
export function ece(scores: ArrayLike<number>, labels: ArrayLike<number>, bins = 10) {
  const cnt = new Float64Array(bins), sp = new Float64Array(bins), sy = new Float64Array(bins);
  for (let i = 0; i < scores.length; i++) {
    const b = Math.min(bins - 1, Math.floor(scores[i] * bins));
    cnt[b]++; sp[b] += scores[i]; sy[b] += labels[i];
  }
  let e = 0;
  const diagram: { bin: number; predicted: number; observed: number; count: number }[] = [];
  for (let b = 0; b < bins; b++) {
    if (!cnt[b]) { diagram.push({ bin: b, predicted: (b + 0.5) / bins, observed: NaN, count: 0 }); continue; }
    const p = sp[b] / cnt[b], o = sy[b] / cnt[b];
    e += (cnt[b] / scores.length) * Math.abs(p - o);
    diagram.push({ bin: b, predicted: p, observed: o, count: cnt[b] });
  }
  return { ece: e, diagram };
}

export function recall(scores: ArrayLike<number>, labels: ArrayLike<number>, thr: number, mask?: ArrayLike<number>): number {
  let tp = 0, p = 0;
  for (let i = 0; i < scores.length; i++) {
    if (mask && !mask[i]) continue;
    if (labels[i]) { p++; if (scores[i] >= thr) tp++; }
  }
  return p ? tp / p : 0;
}

/** Normal quantile (Acklam's approximation). */
export function qnorm(p: number): number {
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/**
 * Minimum detectable effect for a two-arm comparison of proportions with clusters.
 * design effect = 1 + (m - 1) × ICC; n_eff = clustersPerArm × m / deff.
 */
export function powerMde(opts: { areas: number; arms: number; m: number; p: number; icc: number; alpha?: number; power?: number }) {
  const alpha = opts.alpha ?? 0.05, power = opts.power ?? 0.8;
  const deff = 1 + (opts.m - 1) * opts.icc;
  const perArm = opts.areas / opts.arms;
  const nEff = (perArm * opts.m) / deff;
  const z = qnorm(1 - alpha / 2) + qnorm(power);
  const mde = z * Math.sqrt((2 * opts.p * (1 - opts.p)) / nEff);
  return { deff, perArm, nEff, mde };
}
