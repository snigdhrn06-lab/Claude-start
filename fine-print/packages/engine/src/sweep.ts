import { mulberry32 } from './rng.js';
import { sanitisePlan } from './plan.js';
import type { Plan } from './types.js';

/** Deterministic random plans for the exploit sweep. Each plan is held for all four quarters. */
export function randomPlans(n: number, seed = 424242): Plan[] {
  const rng = mulberry32(seed);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(rng() * a.length)];
  const out: Plan[] = [];
  for (let i = 0; i < n; i++) {
    const weights: Plan['weights'] = {};
    for (const m of ['premium', 'accounts', 'csat', 'persistency', 'team'] as const) if (rng() < 0.6) weights[m] = rng();
    out.push(sanitisePlan({
      variableShare: Math.floor(rng() * 13) * 0.05,
      weights,
      curve: pick(['linear', 'cliff', 'accelerator'] as const),
      cap: pick([1.25, 1.5, 2, 3] as const),
      accountRule: pick(['off', 'strict'] as const),
      complaintGate: rng() < 0.5,
      clawback: pick([0, 0.5, 1] as const),
      audit: pick([0, 0.25, 0.5, 1] as const),
      ratchet: pick([0, 0.5, 1] as const),
      tournament: rng() < 0.5,
    }));
  }
  return out;
}
