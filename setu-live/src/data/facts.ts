// The ONLY source of real-world numbers in this app.
// Every other number on screen is either computed by the simulation (and labelled
// "simulated") or comes from this table. The team flips `status` before the finals.

export type FactStatus = 'verified' | 'team-calculation' | 'to-verify';

export interface Fact {
  id: string;
  value: number | number[] | string;
  display: string;
  source: string;
  status: FactStatus;
}

const list = [
  { id: 'accounts_total', value: 59.7, display: '59.7 crore Jan Dhan accounts (4 Nov 2026)', source: 'PMJDY / Ministry of Finance', status: 'verified' },
  { id: 'inoperative', value: 15.37, display: '15.37 crore inoperative (26%)', source: 'Ministry of Finance, Lok Sabha reply', status: 'verified' },
  { id: 'opened_vs_used', value: [3.01, 0.68], display: '+3.01 crore opened vs +0.68 crore in use (Jul 2025 to Aug 2026)', source: 'Team calculation from PMJDY data', status: 'team-calculation' },
  { id: 'quiet_per_year', value: 2.26, display: 'about 2.26 crore accounts go quiet a year', source: 'Team calculation', status: 'team-calculation' },
  { id: 'women_no_phone', value: 51.6, display: "51.6% of rural women don't own a mobile phone", source: 'NFHS-5, as cited in our proposal', status: 'verified' },
  { id: 'fp_failure', value: 40, display: 'about 40% fingerprint failure in one study', source: 'Cited in our Round 1 proposal (one study, one setting)', status: 'verified' },
  { id: 'otp_threshold', value: 5000, display: 'OTP step-up for AePS withdrawals above ₹5,000 from 30 Jun 2026', source: 'NPCI', status: 'to-verify' },
  { id: 'face_auth', value: 'restricted', display: 'Face authentication restricted for AePS cash withdrawals in 2026', source: 'NPCI advisories via device vendors', status: 'to-verify' },
  { id: 'tat_reversal', value: 5, display: 'Failed AePS debit auto-reversed by T+5, ₹100 a day if late', source: 'RBI 2019 TAT circular', status: 'to-verify' },
  { id: 'psb_rrb_share', value: 96, display: 'about 96% of Jan Dhan accounts in public sector banks and RRBs', source: 'PMJDY bank-wise data', status: 'verified' },
  { id: 'fi_index', value: 70.0, display: 'RBI FI-Index 70.0', source: 'RBI', status: 'verified' },
  { id: 'sdg_index', value: 71, display: 'India SDG Index 71/100', source: 'NITI Aayog', status: 'verified' },
  { id: 'nsfi_ii2_i3', value: 'Dec 2026', display: 'NSFI II.2 and I.3 due Dec 2026', source: 'RBI NSFI 2025-30', status: 'verified' },
  { id: 'nsfi_ii3d', value: 'Dec 2028', display: 'NSFI II.3(d) default overdraft due Dec 2028', source: 'RBI NSFI 2025-30', status: 'verified' },
  { id: 'campaign', value: '21 Oct to 31 Dec 2026', display: 'DFS saturation campaign 21 Oct to 31 Dec 2026', source: 'DFS / news reports', status: 'verified' },
  { id: 'pilot_cost', value: [137, 72, 15, 25, 25], display: '₹1.37 crore pilot: ₹72 L engineering, ₹15 L cloud, ₹25 L evaluation, ₹25 L agent rewards', source: 'Team budget', status: 'team-calculation' },
  { id: 'cost_per_account', value: [166, 441], display: '₹166 to ₹441 per account brought into use', source: 'Team calculation', status: 'team-calculation' },
  { id: 'national_cost', value: [27, 63], display: '₹27 to 63 crore a year nationally', source: 'Team calculation', status: 'team-calculation' },
  { id: 'open_cost', value: 250, display: 'about ₹250 to open one account', source: 'MSC 2011', status: 'verified' },
  { id: 'impact_mid', value: [8, 18], display: "8% of each year's new dormancy kept in use (mid case), about 18 lakh accounts", source: 'Team calculation', status: 'team-calculation' },
  { id: 'impact_funnel', value: [2.26, 1.81, 0.9, 0.18], display: '2.26 cr go quiet → 1.81 cr after duplicates → 0.90 cr reached → 18 lakh kept in use', source: 'Team calculation', status: 'team-calculation' },
  { id: 'deposits_upper', value: 640, display: 'up to about ₹640 crore extra deposits a year (upper bound)', source: 'Team calculation', status: 'team-calculation' },
  { id: 'bc_pay_today', value: 15, display: 'agents earn up to about ₹15 a transaction', source: 'Dvara Research, as cited', status: 'verified' },
  { id: 'pilot_power', value: [240, 3, 100, 0.2, 0.05], display: 'about 240 agent areas, 3 arms, ~100 at-risk accounts each, p = 0.2, ICC 0.05 → MDE about 4 to 5 percentage points', source: 'Team assumptions', status: 'team-calculation' },
] as const satisfies readonly Fact[];

export type FactId = (typeof list)[number]['id'];
export const FACT_LIST: readonly Fact[] = list;
export const facts = Object.fromEntries(list.map((f) => [f.id, f])) as Record<FactId, Fact>;
export const fact = (id: FactId) => facts[id];
export const factNum = (id: FactId, i = 0): number => {
  const v = facts[id].value;
  return Array.isArray(v) ? (v[i] as number) : (v as number);
};

// Derived numbers used on screen (pure arithmetic on the facts above).
export const POWER_DEFAULTS = {
  areas: factNum('pilot_power', 0),
  arms: factNum('pilot_power', 1),
  m: factNum('pilot_power', 2),
  p: factNum('pilot_power', 3),
  icc: factNum('pilot_power', 4),
};
