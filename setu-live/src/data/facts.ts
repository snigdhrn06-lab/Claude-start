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
  // From the team's finals deck (v4). Statuses stay 'to-verify' until the team re-checks each source.
  { id: 'accounts_aug2026', value: 59.04, display: '59.04 crore Jan Dhan accounts (Aug 2026, the base for the 26%)', source: 'PMJDY, as cited in team deck v4', status: 'to-verify' },
  { id: 'women_share', value: 55.7, display: '55.7% of Jan Dhan accounts are held by women', source: 'PMJDY, as cited in team deck v4', status: 'to-verify' },
  { id: 'villages_5km', value: 99.92, display: '99.92% of villages have a banking point within 5 km', source: 'DFS, as cited in team deck v4', status: 'to-verify' },
  { id: 'fi_index_prev', value: 64.2, display: 'RBI FI-Index 64.2 (earlier reading), now 70.0', source: 'RBI, as cited in team deck v4', status: 'to-verify' },
  { id: 'dormancy_series', value: [39.6, 14.3, 20.2, 20.9, 23.3, 26.0], display: 'Inoperative share: Mar 2017 39.6%, Nov 2021 14.3%, Dec 2023 20.2%, Nov 2024 20.9%, Jul 2025 23.3%, Aug 2026 26.0%', source: 'Ministry of Finance replies, as cited in team deck v4', status: 'to-verify' },
  { id: 'went_inoperative', value: 2.33, display: '+2.33 crore accounts went inoperative in the same year +3.01 crore were opened', source: 'Team calculation from PMJDY data (deck v4)', status: 'team-calculation' },
  { id: 'state_share', value: [53, 30.7, 30.2, 25.4, 22.7, 17.8], display: '53% of unused accounts are in 5 states: UP 30.7, MP 30.2, Maharashtra 25.4, Bihar 22.7, West Bengal 17.8 (% of the state\'s accounts unused; unit to confirm)', source: 'Team deck v4', status: 'to-verify' },
  { id: 'bank_share', value: [33, 32, 25, 9, 8], display: 'Unused share by bank: Bank of India 33%, Union 32%, SBI 25%, Punjab & Sind 9%, IOB 8% (unit to confirm)', source: 'Team deck v4', status: 'to-verify' },
  { id: 'findex_gap', value: [16, 26], display: 'Findex inactive 16% vs PMJDY inoperative 26%: part of the gap is duplicate accounts', source: 'World Bank Global Findex and PMJDY, as cited in team deck v4', status: 'to-verify' },
  { id: 'camps', value: 2.67, display: '2.67 lakh saturation camps, and +2.33 crore still went inoperative', source: 'DFS, as cited in team deck v4', status: 'to-verify' },
  { id: 'impact_scenarios', value: [2.2, 7.3, 18.0, 20.5, 37.9, 1237, 441, 239, 222, 166], display: 'Kept in use a year: 2.2, 7.3, 18.0, 20.5 or 37.9 lakh accounts, at ₹1,237, ₹441, ₹239, ₹222 or ₹166 each', source: 'Team calculation (deck v4)', status: 'team-calculation' },
  { id: 'pilot_design', value: [8, 3], display: 'Pilot: 8 blocks, 4 in Bihar and 4 in UP, 3 random groups (comparison, Setu through BC agents, Setu through SHGs)', source: 'Team design (deck v4)', status: 'team-calculation' },
  { id: 'dpdp_date', value: '14 May 2027', display: 'DPDP Rules in force 14 May 2027', source: 'MeitY, as cited in team deck v4', status: 'to-verify' },
  // Added for The Setu Experience (team design and team calculations, not results).
  { id: 'pilot_timeline', value: [6, 24], display: 'Six-month pilot, follow-up to month 24', source: 'Team design', status: 'team-calculation' },
  { id: 'impact_shares', value: [20, 50, 20], display: 'Mid case: 20% duplicates removed, 50% of the rest reached, 20% of those start using', source: 'Team calculation (deck v4)', status: 'team-calculation' },
  { id: 'meaningful_use', value: [3, 6], display: 'Meaningful use: a customer-initiated transaction, approved with her own fingerprint, iris or PIN, in at least 3 of 6 months', source: 'Team definition', status: 'team-calculation' },
  { id: 'agent_reward', value: 100, display: 'Proposed ₹100 to the agent for each account that reaches meaningful use', source: 'Team proposal', status: 'team-calculation' },
  { id: 'pmjdy_od', value: 2000, display: '₹2,000 PMJDY overdraft, offered only with consent', source: 'PMJDY scheme rules, as cited in team deck v4', status: 'to-verify' },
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
