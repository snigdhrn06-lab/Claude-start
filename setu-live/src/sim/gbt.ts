// A small gradient-boosted tree ensemble, written from scratch.
// Depth-3 trees, logistic loss, histogram splits (32 quantile bins).

export interface GbtModel {
  cols: number[]; // which feature columns (of the full row) it uses
  nf: number; // full row width
  base: number; // initial log-odds
  trees: Tree[];
  gain: Float64Array; // total split gain per used column (index into cols)
  platt: [number, number]; // calibration: p = sigmoid(a * margin + b)
}
interface Tree { feat: Int16Array; thr: Float32Array; left: Int16Array; right: Int16Array; value: Float32Array }

const BINS = 32;
export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

export function trainGbt(X: Float32Array, nf: number, y: ArrayLike<number>, cols: number[], opts = { rounds: 60, depth: 3, lr: 0.1, lambda: 1, minHess: 2 }): GbtModel {
  const n = y.length;
  const F = cols.length;
  // quantile bin edges per used column
  const edges: Float32Array[] = [];
  const binned = new Uint8Array(n * F);
  const sample = Math.min(n, 5000);
  for (let f = 0; f < F; f++) {
    const c = cols[f];
    const vals: number[] = [];
    for (let s = 0; s < sample; s++) vals.push(X[Math.floor((s * n) / sample) * nf + c]);
    vals.sort((a, b) => a - b);
    const e: number[] = [];
    for (let b = 1; b < BINS; b++) {
      const v = vals[Math.floor((b * vals.length) / BINS)];
      if (!e.length || v > e[e.length - 1]) e.push(v);
    }
    edges.push(Float32Array.from(e));
    for (let i = 0; i < n; i++) {
      const v = X[i * nf + c];
      let lo = 0, hi = e.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (v > e[mid]) lo = mid + 1; else hi = mid; }
      binned[i * F + f] = lo;
    }
  }
  let pos = 0;
  for (let i = 0; i < n; i++) pos += y[i];
  const p0 = Math.min(0.99, Math.max(0.01, pos / n));
  const base = Math.log(p0 / (1 - p0));
  const margin = new Float32Array(n).fill(base);
  const g = new Float32Array(n), h = new Float32Array(n);
  const node = new Int16Array(n);
  const trees: Tree[] = [];
  const gain = new Float64Array(F);
  const maxNodes = (1 << (opts.depth + 1)) - 1;
  const hg = new Float64Array(F * BINS), hh = new Float64Array(F * BINS);

  for (let round = 0; round < opts.rounds; round++) {
    for (let i = 0; i < n; i++) {
      const p = sigmoid(margin[i]);
      g[i] = p - y[i];
      h[i] = Math.max(1e-6, p * (1 - p));
    }
    const t: Tree = { feat: new Int16Array(maxNodes).fill(-1), thr: new Float32Array(maxNodes), left: new Int16Array(maxNodes).fill(-1), right: new Int16Array(maxNodes).fill(-1), value: new Float32Array(maxNodes) };
    node.fill(0);
    let nextId = 1;
    let frontier = [0];
    for (let depth = 0; depth <= opts.depth; depth++) {
      const nextFrontier: number[] = [];
      for (const nd of frontier) {
        hg.fill(0); hh.fill(0);
        let G = 0, H = 0;
        for (let i = 0; i < n; i++) {
          if (node[i] !== nd) continue;
          G += g[i]; H += h[i];
          const row = i * F;
          for (let f = 0; f < F; f++) { const k = f * BINS + binned[row + f]; hg[k] += g[i]; hh[k] += h[i]; }
        }
        t.value[nd] = (-G / (H + opts.lambda)) * opts.lr;
        if (depth === opts.depth || H < opts.minHess * 2) continue;
        const parentScore = (G * G) / (H + opts.lambda);
        let bestGain = 1e-6, bf = -1, bb = -1;
        for (let f = 0; f < F; f++) {
          let gl = 0, hl = 0;
          const nb = edges[f].length;
          for (let b = 0; b < nb; b++) {
            gl += hg[f * BINS + b]; hl += hh[f * BINS + b];
            const gr = G - gl, hr = H - hl;
            if (hl < opts.minHess || hr < opts.minHess) continue;
            const gn = (gl * gl) / (hl + opts.lambda) + (gr * gr) / (hr + opts.lambda) - parentScore;
            if (gn > bestGain) { bestGain = gn; bf = f; bb = b; }
          }
        }
        if (bf < 0 || nextId + 2 > maxNodes) continue;
        const L = nextId++, R = nextId++;
        t.feat[nd] = bf; t.thr[nd] = edges[bf][bb]; t.left[nd] = L; t.right[nd] = R;
        gain[bf] += bestGain;
        for (let i = 0; i < n; i++) if (node[i] === nd) node[i] = binned[i * F + bf] <= bb ? L : R;
        nextFrontier.push(L, R);
      }
      frontier = nextFrontier;
    }
    for (let i = 0; i < n; i++) margin[i] += t.value[node[i]];
    trees.push(t);
  }
  return { cols, nf, base, trees, gain, platt: [1, 0] };
}

export function gbtMargin(m: GbtModel, X: Float32Array, row: number): number {
  let s = m.base;
  const off = row * m.nf;
  for (const t of m.trees) {
    let nd = 0;
    while (t.feat[nd] >= 0) nd = X[off + m.cols[t.feat[nd]]] <= t.thr[nd] ? t.left[nd] : t.right[nd];
    s += t.value[nd];
  }
  return s;
}

interface Flat { col: Int32Array; thr: Float32Array; left: Int32Array; right: Int32Array; value: Float32Array; roots: Int32Array }
const flatCache = new WeakMap<GbtModel, Flat>();
function flatten(m: GbtModel): Flat {
  let f = flatCache.get(m);
  if (f) return f;
  const per = m.trees[0]?.feat.length ?? 0;
  const N = per * m.trees.length;
  f = { col: new Int32Array(N), thr: new Float32Array(N), left: new Int32Array(N), right: new Int32Array(N), value: new Float32Array(N), roots: new Int32Array(m.trees.length) };
  m.trees.forEach((t, k) => {
    const o = k * per;
    f!.roots[k] = o;
    for (let j = 0; j < per; j++) {
      f!.col[o + j] = t.feat[j] >= 0 ? m.cols[t.feat[j]] : -1;
      f!.thr[o + j] = t.thr[j];
      f!.left[o + j] = o + t.left[j];
      f!.right[o + j] = o + t.right[j];
      f!.value[o + j] = t.value[j];
    }
  });
  flatCache.set(m, f);
  return f;
}

export function gbtPredict(m: GbtModel, X: Float32Array, rows: number): Float32Array {
  const out = new Float32Array(rows);
  const [a, b] = m.platt;
  const f = flatten(m);
  const { col, thr, left, right, value, roots } = f;
  const nt = roots.length, nf = m.nf;
  for (let r = 0; r < rows; r++) {
    const off = r * nf;
    let s = m.base;
    for (let k = 0; k < nt; k++) {
      let nd = roots[k];
      let c = col[nd];
      while (c >= 0) {
        nd = X[off + c] <= thr[nd] ? left[nd] : right[nd];
        c = col[nd];
      }
      s += value[nd];
    }
    out[r] = 1 / (1 + Math.exp(-(a * s + b)));
  }
  return out;
}

/** Fit Platt scaling (a, b) on held-out margins by Newton's method. */
export function fitPlatt(margins: Float32Array, y: ArrayLike<number>): [number, number] {
  let a = 1, b = 0;
  for (let it = 0; it < 30; it++) {
    let ga = 0, gb = 0, haa = 0, hab = 0, hbb = 0;
    for (let i = 0; i < margins.length; i++) {
      const z = margins[i];
      const p = sigmoid(a * z + b);
      const d = p - y[i];
      const w = Math.max(1e-9, p * (1 - p));
      ga += d * z; gb += d; haa += w * z * z; hab += w * z; hbb += w;
    }
    haa += 1e-6; hbb += 1e-6;
    const det = haa * hbb - hab * hab;
    if (Math.abs(det) < 1e-12) break;
    a -= (hbb * ga - hab * gb) / det;
    b -= (haa * gb - hab * ga) / det;
  }
  return [a, b];
}

/**
 * Per-feature contributions along the decision path (Saabas-style tree path attribution).
 * Returns contributions in margin units, indexed by used-column position.
 */
export function gbtContrib(m: GbtModel, X: Float32Array, row: number): Float32Array {
  const c = new Float32Array(m.cols.length);
  const off = row * m.nf;
  for (const t of m.trees) {
    let nd = 0;
    while (t.feat[nd] >= 0) {
      const f = t.feat[nd];
      const nx = X[off + m.cols[f]] <= t.thr[nd] ? t.left[nd] : t.right[nd];
      c[f] += t.value[nx] - t.value[nd];
      nd = nx;
    }
  }
  return c;
}
