// Shared engine types. Everything here is plain JSON-serialisable data so the
// whole GameState can be saved to localStorage and replayed deterministically.

export type Action = 'ADV' | 'PUSH' | 'ACQ' | 'GHOST' | 'SERV' | 'REF' | 'COAST';
export type Allocation = Record<Action, number>; // non-negative integers summing to 10
export type Timing = -1 | 0 | 1;
export type Metric = 'premium' | 'accounts' | 'csat' | 'persistency' | 'team';
export type Quarter = 1 | 2 | 3 | 4;

export interface Plan {
  variableShare: number; // 0..0.6
  weights: Partial<Record<Metric, number>>; // normalised to sum to 1
  curve: 'linear' | 'cliff' | 'accelerator';
  cap: 1.25 | 1.5 | 2.0 | 3.0; // 3.0 means "no cap" (hard ceiling f = 3)
  accountRule: 'off' | 'strict';
  complaintGate: boolean;
  clawback: 0 | 0.5 | 1;
  audit: 0 | 0.25 | 0.5 | 1;
  ratchet: 0 | 0.5 | 1;
  tournament: boolean;
}

export interface Persona {
  id: string;
  name: string;
  k: number;
  c: number;
  g: number;
  lambda: number;
  theta: number;
  mu: number;
  tournamentWeight: number;
  teamWeight: number;
  fairnessQuitFast: boolean;
  voice: string;
  tenure: number; // years at the bank (display only)
  note: string; // previous manager's note (display only)
  rookie?: boolean;
}

export type ReasonCode =
  | 'ACCOUNTS_CHEAP'
  | 'PUSH_PAYS'
  | 'SERVICE_UNPAID'
  | 'AT_CAP'
  | 'BELOW_CLIFF'
  | 'SANDBAGGED'
  | 'PULLED_FORWARD'
  | 'RATCHET_FEAR'
  | 'TEAM_FREE_RIDE'
  | 'HELPING_TEAM'
  | 'INTRINSIC'
  | 'CROWDED_OUT'
  | 'UNDERPAID'
  | 'CLAWBACK_DETERRED'
  | 'AUDIT_DETERRED';

export type Topic = 'accounts' | 'customers' | 'service' | 'timing' | 'pay' | 'team' | 'other';
export type Disclosure = 'open' | 'guarded' | 'hidden';

export type ConceptId =
  | 'multitasking'
  | 'displacement'
  | 'goodhart'
  | 'crowding_out'
  | 'timing_games'
  | 'ratchet'
  | 'free_riding'
  | 'sorting'
  | 'delayed_cost'
  | 'regulatory_penalty';

export type GamingFlagId = 'ghost_accounts' | 'mis_selling' | 'timing' | 'free_riding';
export interface GamingFlag {
  id: GamingFlagId;
  metric: Metric;
  detail: string;
}

export interface LedgerItem {
  id: string;
  label: string;
  amount: number; // ₹ lakh, positive = value to the bank
  quarterOrigin: number; // 0 = baseline quarter
  quarterRecognised: number; // 5 = end-of-game provision
  rmId?: string;
  kind: LedgerKind;
  formula: string;
  inputs: Record<string, number>;
}

export type LedgerKind =
  | 'margin'
  | 'accounts'
  | 'book'
  | 'fixedPay'
  | 'bonus'
  | 'prize'
  | 'remediation'
  | 'lapse'
  | 'clawback'
  | 'audit'
  | 'hiring'
  | 'inspection'
  | 'viral'
  | 'provision';

export interface InspectionResult {
  conductRiskStock: number;
  penalty: number;
  surcharge: number;
  ghostFound: number;
  misSoldFound: number;
  auditIntensityUsed: number;
}

export type GameEvent =
  | { type: 'rally'; quarter: number; week: number; headline: string }
  | { type: 'inspection'; quarter: number; week: number; headline: string }
  | { type: 'viral'; quarter: number; week: number; headline: string }
  | { type: 'resignation'; quarter: number; week: number; rmId: string; name: string; replacementName: string; headline: string };

export interface RunnerUp {
  allocation: Allocation;
  timing: Timing;
  utility: number;
}

export interface RMQuarterResult {
  rmId: string;
  name: string;
  slot: number;
  k: number;
  allocation: Allocation;
  timing: Timing;
  premium: number;
  premiumBase: number;
  pulled: number; // premium pulled forward from next quarter (τ = +1)
  deferred: number; // premium pushed into next quarter (τ = −1)
  carryIn: number; // signed premium carried in from last quarter's timing
  unsuitable: number;
  referralPremium: number;
  genuineAccounts: number;
  ghostAccounts: number;
  measuredAccounts: number;
  csat: number;
  persistencyReported: number;
  teamPremium: number;
  complaints: number;
  targets: { premium: number; accounts: number; csat: number; persistency: number; team: number };
  score: number;
  payout: number; // f(S) after cap
  bonus: number; // gross bonus B
  auditPenalty: number; // part of B forfeited after audit
  prize: number;
  pay: number; // fixed + bonus − audit penalty + prize
  gateTriggered: boolean;
  atCap: boolean;
  clawbackDue: number; // recovered two quarters later
  auditGhostFound: number;
  auditMisSoldFound: number;
  utility: number;
  utilityBreakdown: Record<string, number>;
  runnerUp: RunnerUp;
  trueValueNow: number;
  trueValueOrigin: number; // full-cycle value of this quarter's work (incl. later items, excl. desk-level)
  weekly: number[];
  reasons: ReasonCode[];
  resigned: boolean;
}

export interface DeskSummary {
  premium: number;
  measuredAccounts: number;
  ghostAccounts: number;
  unsuitable: number;
  teamPremium: number;
  bonusTotal: number;
  payTotal: number;
  auditCost: number;
  trueValue: number; // value recognised this quarter (incl. end provision in Q4? no: see endProvision)
  recognisedItems: LedgerItem[];
  pendingItems: LedgerItem[];
  conductRiskStock: number;
  complaints: number;
  serv: number;
  inspection?: InspectionResult;
  endProvision?: number;
  endItems?: LedgerItem[];
}

export interface QuarterResult {
  quarter: Quarter;
  plan: Plan;
  rms: RMQuarterResult[];
  desk: DeskSummary;
  events: GameEvent[];
  gamingFlags: GamingFlag[];
  conceptsEncountered: ConceptId[]; // concepts first observed this quarter
  cumulativeTrueValue: number; // Q1..this quarter, plus end provision at Q4
}

export interface RMState {
  slot: number;
  persona: Persona;
  targetPremium: number;
  targetAccounts: number;
  lastAlloc: Allocation;
  lastTiming: Timing;
  carryIn: number; // signed premium arriving this quarter from last quarter's timing choice
  history: ({ premium: number; unsuitable: number } | null)[]; // index = quarter (0 = baseline); null = not on the desk
  lowPayStreak: number;
  lastOutput: { premium: number; referral: number; score: number };
  hiredQuarter: number;
}

export interface GameState {
  seed: number;
  quarter: number; // last completed quarter (0 = none)
  rms: RMState[];
  plans: Plan[];
  results: QuarterResult[];
  ledger: LedgerItem[]; // every item ever created
  conductRisk: number;
  ghostStock: number;
  lastPlan: Plan; // plan in force last quarter (baseline plan before Q1)
  concepts: ConceptId[];
  lastTrueValue: number;
  rookieCount: number;
  baseline: BaselineSummary;
}

export interface BaselineSummary {
  allocation: Allocation;
  plan: Plan;
  premium: number;
  measuredAccounts: number;
  csat: number;
  serv: number;
  bonusTotal: number;
  trueValue: number;
  unsuitable: number;
  perRM: { rmId: string; name: string; premium: number; accounts: number; csat: number; bonus: number; trueValue: number }[];
}
