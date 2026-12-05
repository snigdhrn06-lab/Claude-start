// Multinomial logistic regression (softmax) with L2, trained by full-batch gradient descent.

export interface Softmax {
  cols: number[];
  nf: number;
  k: number;
  mean: Float64Array;
  sd: Float64Array;
  W: Float64Array; // k × (d + 1)
}

export function trainSoftmax(X: Float32Array, nf: number, rows: number[], y: number[], cols: number[], k: number, opts: { iters: number; lr: number; l2: number; init?: Softmax } = { iters: 300, lr: 0.05, l2: 1e-3 }): Softmax {
  const n = rows.length, d = cols.length;
  const mean = new Float64Array(d), sd = new Float64Array(d);
  if (opts.init) { mean.set(opts.init.mean); sd.set(opts.init.sd); }
  else for (let j = 0; j < d; j++) {
    let s = 0, s2 = 0;
    for (const r of rows) { const v = X[r * nf + cols[j]]; s += v; s2 += v * v; }
    mean[j] = s / n;
    sd[j] = Math.sqrt(Math.max(1e-9, s2 / n - mean[j] ** 2)) || 1;
  }
  const Z = new Float64Array(n * d);
  rows.forEach((r, i) => { for (let j = 0; j < d; j++) Z[i * d + j] = (X[r * nf + cols[j]] - mean[j]) / sd[j]; });
  const D = d + 1;
  const W = opts.init ? opts.init.W.slice() : new Float64Array(k * D);
  const grad = new Float64Array(k * D);
  const p = new Float64Array(k);
  // Adam
  const m1 = new Float64Array(k * D), m2 = new Float64Array(k * D);
  for (let it = 1; it <= opts.iters; it++) {
    grad.fill(0);
    for (let i = 0; i < n; i++) {
      let mx = -Infinity;
      for (let c = 0; c < k; c++) {
        let s = W[c * D + d];
        for (let j = 0; j < d; j++) s += W[c * D + j] * Z[i * d + j];
        p[c] = s; if (s > mx) mx = s;
      }
      let tot = 0;
      for (let c = 0; c < k; c++) { p[c] = Math.exp(p[c] - mx); tot += p[c]; }
      for (let c = 0; c < k; c++) {
        const e = p[c] / tot - (y[i] === c ? 1 : 0);
        for (let j = 0; j < d; j++) grad[c * D + j] += e * Z[i * d + j];
        grad[c * D + d] += e;
      }
    }
    const lr = opts.lr;
    for (let q = 0; q < k * D; q++) {
      const gq = grad[q] / n + (q % D !== d ? opts.l2 * W[q] : 0);
      m1[q] = 0.9 * m1[q] + 0.1 * gq;
      m2[q] = 0.999 * m2[q] + 0.001 * gq * gq;
      const mh = m1[q] / (1 - 0.9 ** it), vh = m2[q] / (1 - 0.999 ** it);
      W[q] -= (lr * mh) / (Math.sqrt(vh) + 1e-8);
    }
  }
  return { cols, nf, k, mean, sd, W };
}

export function softmaxProba(m: Softmax, X: Float32Array, row: number, out: Float64Array): void {
  const d = m.cols.length, D = d + 1;
  let mx = -Infinity;
  for (let c = 0; c < m.k; c++) {
    let s = m.W[c * D + d];
    for (let j = 0; j < d; j++) s += m.W[c * D + j] * ((X[row * m.nf + m.cols[j]] - m.mean[j]) / m.sd[j]);
    out[c] = s; if (s > mx) mx = s;
  }
  let tot = 0;
  for (let c = 0; c < m.k; c++) { out[c] = Math.exp(out[c] - mx); tot += out[c]; }
  for (let c = 0; c < m.k; c++) out[c] /= tot;
}

export function softmaxPredict(m: Softmax, X: Float32Array, row: number): number {
  const p = new Float64Array(m.k);
  softmaxProba(m, X, row, p);
  let best = 0;
  for (let c = 1; c < m.k; c++) if (p[c] > p[best]) best = c;
  return best;
}

/** Contribution of each used column to the predicted class (coefficient × standardised value). */
export function softmaxContrib(m: Softmax, X: Float32Array, row: number, cls: number): Float64Array {
  const d = m.cols.length, D = d + 1;
  const c = new Float64Array(d);
  for (let j = 0; j < d; j++) c[j] = m.W[cls * D + j] * ((X[row * m.nf + m.cols[j]] - m.mean[j]) / m.sd[j]);
  return c;
}
