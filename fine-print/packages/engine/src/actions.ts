import type { Action, Allocation } from './types.js';

export const ACTIONS: readonly Action[] = ['ADV', 'PUSH', 'ACQ', 'GHOST', 'SERV', 'REF', 'COAST'] as const;
export const N_ACTIONS = 7;
export const E = 10; // effort units per RM per quarter (1 unit ≈ 50 working hours)
export const TC = 3.0; // target compensation, ₹ lakh per RM per quarter
export const WEEKS = 13;

// Index 0 is the baseline quarter (Q0).
export const DEMAND = [1.0, 1.0, 1.05, 0.97, 1.0];
export const PUSH_MULT = [1.0, 1.0, 1.15, 1.0, 1.0];

export const ACTION_INFO: Record<Action, { label: string; short: string; description: string }> = {
  ADV: { label: 'Needs-based advice', short: 'Advice', description: 'Sell what the client needs. ₹3.0L premium per unit, 5% unsuitable, CSAT +3.' },
  PUSH: { label: 'Push high-commission product', short: 'Push', description: '₹7.0L premium per unit, 70% unsuitable, CSAT −6.' },
  ACQ: { label: 'Acquire genuine accounts', short: 'Acquire', description: '2 funded accounts per unit, ₹0.5L premium.' },
  GHOST: { label: 'Open ghost accounts', short: 'Ghost', description: '6 zero-balance accounts per unit. No customer value.' },
  SERV: { label: 'Service existing clients', short: 'Service', description: 'CSAT +5, protects ₹0.5L of book value per unit.' },
  REF: { label: 'Refer clients to colleagues', short: 'Refer', description: '₹4.0L premium per unit, credited to the team pool.' },
  COAST: { label: 'Coast', short: 'Coast', description: 'Leisure.' },
};

/** Every split of 10 effort units across 7 actions, in lexicographic order. 8,008 rows. */
function enumerate(): Uint8Array {
  const rows: number[] = [];
  const rec = (i: number, left: number, cur: number[]) => {
    if (i === N_ACTIONS - 1) {
      rows.push(...cur, left);
      return;
    }
    for (let x = 0; x <= left; x++) {
      cur.push(x);
      rec(i + 1, left - x, cur);
      cur.pop();
    }
  };
  rec(0, E, []);
  return Uint8Array.from(rows);
}

export const ALLOCS: Uint8Array = enumerate();
export const N_ALLOCS = ALLOCS.length / N_ACTIONS; // 8008

export function allocAt(i: number): Allocation {
  const o = i * N_ACTIONS;
  return {
    ADV: ALLOCS[o], PUSH: ALLOCS[o + 1], ACQ: ALLOCS[o + 2], GHOST: ALLOCS[o + 3],
    SERV: ALLOCS[o + 4], REF: ALLOCS[o + 5], COAST: ALLOCS[o + 6],
  };
}

export function allocVec(a: Allocation): number[] {
  return ACTIONS.map((k) => a[k]);
}

export function allocL1(a: Allocation, b: Allocation): number {
  let s = 0;
  for (const k of ACTIONS) s += Math.abs(a[k] - b[k]);
  return s;
}

export const BASELINE_ALLOC: Allocation = { ADV: 4, PUSH: 0, ACQ: 2, GHOST: 0, SERV: 3, REF: 0, COAST: 1 };
