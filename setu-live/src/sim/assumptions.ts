// Simulation assumptions. NOT measured data.
// Every probability that shapes the synthetic world lives here, and the Evidence
// screen prints each one in plain words.

export const CAUSES = ['fingerprint', 'no-phone', 'moved', 'scheme-ended', 'agent-gone', 'doesnt-need'] as const;
export type Cause = (typeof CAUSES)[number];
export type LatentCause = Cause | 'healthy';
export const CAUSE_INDEX: Record<Cause, number> = {
  fingerprint: 0, 'no-phone': 1, moved: 2, 'scheme-ended': 3, 'agent-gone': 4, 'doesnt-need': 5,
};

export const CAUSE_LABEL: Record<Cause, string> = {
  fingerprint: 'Fingerprint fails',
  'no-phone': 'No phone of her own',
  moved: 'Payments moved',
  'scheme-ended': 'Scheme ended',
  'agent-gone': 'Agent gone',
  'doesnt-need': "Doesn't need it",
};

export const CAUSE_FIX: Record<Cause, { fix: string; rail: string; owner: 'agent' | 'shg' | 'branch' | 'none' }> = {
  fingerprint: { fix: 'Iris at the agent, or card + PIN at a micro-ATM, then a biometric update', rail: 'AePS iris · micro-ATM card + PIN · Aadhaar update camp', owner: 'agent' },
  'no-phone': { fix: 'Card + PIN withdrawal, help register a number she controls', rail: 'micro-ATM card + PIN · branch', owner: 'agent' },
  moved: { fix: 'Re-seed at the next branch contact, or mark as duplicate. No visit', rail: 'Branch (NPCI mapper re-seed)', owner: 'branch' },
  'scheme-ended': { fix: 'Offer the PMJDY overdraft, only with her consent', rail: 'PMJDY overdraft', owner: 'agent' },
  'agent-gone': { fix: 'Route to an SHG member or another agent', rail: 'SHG network', owner: 'shg' },
  'doesnt-need': { fix: 'Leave it alone. Her choice', rail: 'No action', owner: 'none' },
};

export const ASSUMPTIONS = {
  womenShare: { value: 0.62, text: 'Share of account holders who are women' },
  phoneWomen: { value: 0.48, text: 'Women who own a phone' },
  phoneMen: { value: 0.85, text: 'Men who own a phone' },
  aadhaarMobileHersIfPhone: { value: 0.7, text: 'If she owns a phone, chance the Aadhaar-linked number is hers' },

  causeMix: {
    value: { healthy: 0.5, fingerprint: 0.11, 'no-phone': 0.1, moved: 0.1, 'scheme-ended': 0.08, 'doesnt-need': 0.11 } as Record<Exclude<LatentCause, 'agent-gone'>, number>,
    text: 'Starting mix of hidden causes (agent-gone is added later, from agents that stop working)',
  },
  fingerprintAgeBoost: { value: 2.2, text: 'Fingerprint failure is this many times likelier for age 45+ or manual labour' },
  noPhoneNeedsNoOwnPhone: { value: 0.85, text: 'Share of no-phone cases where she has no phone of her own (otherwise the Aadhaar number is someone else\'s)' },

  onsetRange: { value: [-40, 28] as [number, number], text: 'Month the silence starts, uniform in this range (month 1 is the first month of the bank extract)' },
  agentsGone: { value: 5, text: 'Number of the 40 agents who stop working at some point' },
  agentGoneConvert: { value: 0.75, text: 'Chance an active account on a vanished agent goes quiet because of it' },

  healthySelfRate: { value: [1.2, 3.5] as [number, number], text: 'Healthy accounts: self-initiated transactions a month (range of averages)' },
  doesntNeedRate: { value: 0.04, text: "Doesn't need it: chance of a self-initiated transaction in a month" },
  fpFailRate: { value: [0.12, 0.75] as [number, number], text: 'Fingerprint cause: failure rate rises from 12% to 75% in the 5 months before silence' },
  fpRetry: { value: 0.3, text: 'Fingerprint cause: chance she tries again in a quiet month (and fails)' },
  otpBlockedRetry: { value: 0.35, text: 'No-phone cause: chance of an OTP-blocked attempt in a quiet month' },
  migrantGap: { value: 0.3, text: 'Healthy accounts: share with one long gap (migration for work), 4 to 15 months with no own transaction' },
  selfReturn: { value: 0.008, text: 'Quiet accounts: monthly chance she finds her own way back (without any outreach)' },
  baseFailRate: { value: 0.03, text: 'Background authentication failure rate for everyone' },

  matchSuccess: { value: 0.72, text: 'Chance a visit works when the fix matches the true cause' },
  mismatchSuccess: { value: 0.07, text: 'Chance a visit works when the fix does not match the cause' },
  movedContact: { value: 0.22, text: 'Moved: chance a month that she has a branch contact where re-seeding is offered' },
  movedReseed: { value: 0.55, text: 'Moved: chance she wants this account re-seeded (otherwise it is marked as duplicate)' },
  overdraftConsent: { value: 0.5, text: 'Scheme ended: chance she consents to the overdraft offer' },
  relapse: { value: 0.035, text: 'Monthly chance a reactivated account goes quiet again' },
  reactivatedRate: { value: 1.5, text: 'Reactivated accounts: average self-initiated transactions a month' },
  normalOutreach: { value: 0.004, text: 'Without Setu: monthly chance normal outreach brings a quiet account back' },
  bonusEffort: { value: 80, text: 'Bonus response: visit effort rises as 1 − e^(−bonus/80). A labelled guess' },
  gamingAgents: { value: 2, text: 'Agents who fake activity (tiny same-day self transactions) to claim bonuses' },
  stage0Share: { value: 0.08, text: 'Stage 0: share of quiet accounts whose real reason is recorded by agents and SHGs' },
  labelNoise: { value: 0.1, text: 'Stage 0: share of recorded reasons that are wrong' },
  someoneElse: { value: 0.12, text: 'Optional module (off by default): share of healthy women whose transactions are done by someone else. A hypothesis the pilot will test' },
} as const;
