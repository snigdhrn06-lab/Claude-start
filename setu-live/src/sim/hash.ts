// Order-independent deterministic randomness: u(seed, i, m, salt) in [0,1).
// Lets any month of any account be regenerated without replaying a stream.
export function hrand(a: number, b: number, c: number, d: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b);
  h ^= Math.imul((b + 0x632be5ab) | 0, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f);
  h ^= Math.imul((c + 0x165667b1) | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= Math.imul((d + 0x7f4a7c15) | 0, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Poisson draw from a single uniform (inverse CDF). */
export function poissonU(lambda: number, u: number): number {
  if (lambda <= 0) return 0;
  let p = Math.exp(-lambda);
  let s = p;
  let k = 0;
  while (u > s && k < 30) {
    k++;
    p *= lambda / k;
    s += p;
  }
  return k;
}
