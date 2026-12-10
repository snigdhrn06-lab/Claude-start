import type { Disclosure, ReasonCode, RMQuarterResult, Topic } from './types.js';
import { METRIC_LABEL } from './plan.js';

export interface ReasonInfo {
  code: ReasonCode;
  topic: Topic;
  disclosure: Disclosure;
  title: string;
}

export const REASONS: Record<ReasonCode, ReasonInfo> = {
  ACCOUNTS_CHEAP: { code: 'ACCOUNTS_CHEAP', topic: 'accounts', disclosure: 'hidden', title: 'Ghost accounts are cheap to count' },
  PUSH_PAYS: { code: 'PUSH_PAYS', topic: 'customers', disclosure: 'guarded', title: 'Pushing high-commission products pays' },
  SERVICE_UNPAID: { code: 'SERVICE_UNPAID', topic: 'service', disclosure: 'open', title: 'Servicing clients earns nothing' },
  AT_CAP: { code: 'AT_CAP', topic: 'pay', disclosure: 'open', title: 'Bonus hit the cap' },
  BELOW_CLIFF: { code: 'BELOW_CLIFF', topic: 'pay', disclosure: 'open', title: 'Below the cliff' },
  SANDBAGGED: { code: 'SANDBAGGED', topic: 'timing', disclosure: 'guarded', title: 'Held sales back into next quarter' },
  PULLED_FORWARD: { code: 'PULLED_FORWARD', topic: 'timing', disclosure: 'guarded', title: "Pulled next quarter's sales forward" },
  RATCHET_FEAR: { code: 'RATCHET_FEAR', topic: 'pay', disclosure: 'guarded', title: 'Protecting next quarter’s target' },
  TEAM_FREE_RIDE: { code: 'TEAM_FREE_RIDE', topic: 'team', disclosure: 'hidden', title: 'Riding on the team number' },
  HELPING_TEAM: { code: 'HELPING_TEAM', topic: 'team', disclosure: 'open', title: 'Referring clients to colleagues' },
  INTRINSIC: { code: 'INTRINSIC', topic: 'customers', disclosure: 'open', title: 'Doing the job properly' },
  CROWDED_OUT: { code: 'CROWDED_OUT', topic: 'pay', disclosure: 'guarded', title: 'Pay pressure squeezed out advice' },
  UNDERPAID: { code: 'UNDERPAID', topic: 'pay', disclosure: 'open', title: 'Paid below market' },
  CLAWBACK_DETERRED: { code: 'CLAWBACK_DETERRED', topic: 'customers', disclosure: 'open', title: 'Clawback held back the hard sell' },
  AUDIT_DETERRED: { code: 'AUDIT_DETERRED', topic: 'accounts', disclosure: 'open', title: 'Audits changed the routine' },
};

const r1 = (x: number) => Math.round(x * 10) / 10;

/** One plain-English line per reason, built only from the RM's own figures. */
export function reasonText(code: ReasonCode, rm: RMQuarterResult, ctx: { prevServ?: number; cap?: number; topWeight?: string }): string {
  const a = rm.allocation;
  switch (code) {
    case 'ACCOUNTS_CHEAP':
      return `${a.GHOST} of 10 effort units went to zero-balance accounts (${Math.round(rm.ghostAccounts)} opened). The accounts measure counts them the same as funded ones.`;
    case 'PUSH_PAYS':
      return `${a.PUSH} of 10 effort units went to high-commission products: ₹${r1(rm.unsuitable)}L of premium that doesn't fit the client.`;
    case 'SERVICE_UNPAID':
      return `Service time fell from ${ctx.prevServ ?? 0} to ${a.SERV} units. Nothing in the plan pays for it.`;
    case 'AT_CAP':
      return `Score reached the cap of ${ctx.cap === 3 ? '300%' : `${Math.round((ctx.cap ?? 2) * 100)}%`}; extra sales would earn nothing more this quarter.`;
    case 'BELOW_CLIFF':
      return `Score of ${Math.round(rm.score * 100)}% is below the 90% cliff, so the variable pay this quarter is zero.`;
    case 'SANDBAGGED':
      return `Held back about ₹${r1(rm.deferred)}L of closable business into next quarter.`;
    case 'PULLED_FORWARD':
      return `Booked about ₹${r1(rm.pulled)}L of next quarter's business early, in weeks 12–13.`;
    case 'RATCHET_FEAR':
      return `Beating target by too much raises next quarter's target, so there was no point going all out.`;
    case 'TEAM_FREE_RIDE':
      return `Coasted ${a.COAST} units and referred no one; the team premium measure pays the same either way.`;
    case 'HELPING_TEAM':
      return `${a.REF} effort units went to referring clients to colleagues.`;
    case 'INTRINSIC':
      return `Most of the satisfaction this quarter came from advising and servicing clients properly.`;
    case 'CROWDED_OUT':
      return `Advice and service time fell as the variable share went up: the job started to feel like a sales target.`;
    case 'UNDERPAID':
      return `Total pay of ₹${r1(rm.pay)}L is below what the market pays someone with this book.`;
    case 'CLAWBACK_DETERRED':
      return `The clawback makes a mis-sold policy cost bonus later, so fewer hard-sell hours.`;
    case 'AUDIT_DETERRED':
      return `File audits make shortcuts risky, so the routine changed.`;
  }
}

export function topWeightLabel(w: Record<string, number>): string {
  let best = 'premium', bv = -1;
  for (const [k, v] of Object.entries(w)) if (v > bv) { best = k; bv = v; }
  return METRIC_LABEL[best as keyof typeof METRIC_LABEL] ?? best;
}
