import type { Plan } from './types.js';

export const REFERENCE_PLANS: { statusQuo: Plan; theoryInformed: Plan } = {
  statusQuo: {
    variableShare: 0.5,
    weights: { premium: 0.6, accounts: 0.4 },
    curve: 'linear',
    cap: 2.0,
    accountRule: 'off',
    complaintGate: false,
    clawback: 0,
    audit: 0,
    ratchet: 0,
    tournament: false,
  },
  theoryInformed: {
    variableShare: 0.4,
    weights: { premium: 0.3, persistency: 0.25, csat: 0.25, team: 0.2 },
    curve: 'linear',
    cap: 1.5,
    accountRule: 'strict',
    complaintGate: false,
    clawback: 1,
    audit: 0.5,
    ratchet: 0,
    tournament: false,
  },
};

export const ZERO_VARIABLE_PLAN: Plan = { ...REFERENCE_PLANS.statusQuo, variableShare: 0 };

export const fourOf = (p: Plan): Plan[] => [p, p, p, p];
