// Plain-language names: the single source for every label the player sees.
// `tech` and `card` feed hover-cards, the glossary and the Codex.
import type { Metric } from '../engine';

export interface Term { label: string; short?: string; tech?: string; card: string }

export const TERMS = {
  sales: { label: 'Sales', tech: 'Premium', card: 'Insurance premium sold this quarter, in ₹ lakh.' },
  accounts: { label: 'New accounts', card: 'Savings accounts opened. Some may never get a rupee in them.' },
  happy: { label: 'Happy customers', tech: 'CSAT', card: 'Customer satisfaction score (CSAT), 0–100, from a survey of this RM’s clients.' },
  stick: { label: 'Policies that stick', tech: 'Persistency', card: 'Share of policies still active a year later (persistency). It is reported a quarter late.' },
  team: { label: 'Team sales', tech: 'Team premium', card: 'Sales across the whole desk, shared equally between the RMs.' },
  bonusShare: { label: 'Bonus share of pay', tech: 'Variable share', card: 'How much of each RM’s ₹3.0L quarterly pay depends on results. The rest is fixed salary.' },
  curve: { label: 'How the bonus pays out', tech: 'Payout curve', card: 'How a score against target turns into bonus.' },
  cap: { label: 'Bonus cap', card: 'The most the bonus can reach, as a share of the target bonus.' },
  accountRule: { label: 'Account rule', card: 'Funded only: an account counts once it holds ₹25,000 within 30 days.' },
  complaintRule: { label: 'Complaint rule', tech: 'Complaint gate', card: 'If an RM’s complaints exceed 3% of their new policies, half their bonus is withheld.' },
  takeBack: { label: 'Take-back rule', tech: 'Clawback', card: 'Clawback: recover bonus if a sale goes bad. Recovered two quarters later.' },
  audits: { label: 'Audits', tech: 'File audit', card: 'Compliance checks files. Bonus on fake accounts and mis-sold policies it finds is forfeited.' },
  risingTargets: { label: 'Rising targets', tech: 'Ratchet', card: 'Beat your target and next quarter’s target rises by a share of the excess.' },
  prize: { label: 'Top-performer prize', tech: 'Tournament', card: 'The best score on the desk each quarter wins an extra ₹0.5L.' },
  realProfit: { label: 'Real profit', tech: 'True economic value', card: 'What the quarter’s work is really worth to the bank once every later cost has landed: complaints, cancelled policies, penalties.' },
  bookedNow: { label: 'Booked this quarter', tech: 'Recognised value', card: 'Profit that shows up in this quarter’s books. Some costs of this quarter’s work arrive later.' },
  scoreboard: { label: 'Scoreboard', tech: 'Measured results', card: 'What your plan measured and paid for.' },
  regulatorRisk: { label: 'Regulator risk', tech: 'Conduct-risk stock', card: 'Mis-sold policies and fake accounts pile up here. The regulator prices them when it inspects.' },
  complaints: { label: 'Complaints and cancelled policies', tech: 'Remediation and lapses', card: 'Money paid back to mis-sold clients, and margin lost when policies are cancelled.' },
  misSold: { label: 'Mis-sold policies', tech: 'Unsuitable premium', card: 'Policies sold to clients who didn’t need them. They come back as complaints.' },
  ghosts: { label: 'Ghost accounts', tech: 'Zero-balance accounts', card: 'Accounts opened with no money in them. They count, but they’re worth nothing.' },
  stillToCome: { label: 'Still to come', card: 'Costs caused by this quarter’s work that will land in later quarters.' },
} satisfies Record<string, Term>;

export type TermId = keyof typeof TERMS;

export const METRIC_TERM: Record<Metric, TermId> = { premium: 'sales', accounts: 'accounts', csat: 'happy', persistency: 'stick', team: 'team' };
export const metricLabel = (m: Metric) => TERMS[METRIC_TERM[m]].label;

/** Activities, as players see them. */
export const ACTIVITY = {
  ADV: { label: 'Honest advice', short: 'Advice' },
  PUSH: { label: 'Hard-selling', short: 'Hard sell' },
  ACQ: { label: 'Real new accounts', short: 'Accounts' },
  GHOST: { label: 'Ghost accounts', short: 'Ghosts' },
  SERV: { label: 'Looking after clients', short: 'Service' },
  REF: { label: 'Passing leads to the team', short: 'Referrals' },
  COAST: { label: 'Coasting', short: 'Coasting' },
} as const;
