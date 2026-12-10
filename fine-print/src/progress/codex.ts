// The Codex: 18 cards, each unlocked by seeing the effect in your own run (never by reading).
import { CONCEPTS, type ConceptId, type ProgressEvent } from '../engine';

export interface CodexCard { id: string; name: string; plain: string; source?: string; how: string; icon: 'ghost' | 'plane' | 'coin' | 'heart' | 'coffee' | 'shield' | 'search' | 'chart' | 'trophy' | 'refer' | 'stamp' | 'book' | 'calendar' }

const CONCEPT_ICON: Record<ConceptId, CodexCard['icon']> = {
  multitasking: 'chart', displacement: 'refer', goodhart: 'stamp', crowding_out: 'heart', timing_games: 'calendar',
  ratchet: 'chart', free_riding: 'coffee', sorting: 'trophy', delayed_cost: 'plane', regulatory_penalty: 'shield',
};

export const CODEX: CodexCard[] = [
  ...(Object.entries(CONCEPTS) as [ConceptId, (typeof CONCEPTS)[ConceptId]][]).map(([id, c]) => ({
    id, name: c.name, plain: c.plain, source: c.source, how: 'Happens in your run when the conditions are right.', icon: CONCEPT_ICON[id],
  })),
  { id: 'ghost_accounts', name: 'Ghost accounts', plain: 'Accounts opened with no money in them. They count on the scoreboard and earn the bank nothing.', how: 'Pay for new accounts without a funded-only rule.', icon: 'ghost' },
  { id: 'mis_selling', name: 'Mis-selling', plain: 'Policies sold to people who did not need them. Profit now, refunds and complaints later.', how: 'Pay heavily on sales with no take-back rule.', icon: 'plane' },
  { id: 'timing', name: 'Moving sales between quarters', plain: 'Holding signed business back, or pulling next quarter’s in early, to hit a payout kink.', how: 'Use a cliff, a cap or rising targets.', icon: 'calendar' },
  { id: 'free_riding_flag', name: 'Coasting on the team', plain: 'When the team number pays the same either way, someone stops pulling their weight.', how: 'Put a large weight on team sales.', icon: 'coffee' },
  { id: 'resignation', name: 'Walking out', plain: 'Underpaid stars leave, and replacing them costs ₹1.5L and a rookie’s learning curve.', how: 'Pay your best people well below market.', icon: 'trophy' },
  { id: 'regulator', name: 'The regulator calls', plain: 'Mis-sold policies and fake accounts pile up as regulator risk until an inspection turns them into a fine.', how: 'Let regulator risk build until Q3.', icon: 'shield' },
  { id: 'cap', name: 'Hitting the cap', plain: 'Above the cap, more sales earn nothing, so effort stops there or moves to next quarter.', how: 'Set a tight cap and strong pay.', icon: 'stamp' },
  { id: 'clean_quarter', name: 'A clean quarter', plain: 'No gaming flags at all. Proof that the plan, not the people, was the problem.', how: 'Design a quarter with no gaming.', icon: 'heart' },
];
export const CODEX_IDS = CODEX.map((c) => c.id);

/** Codex ids unlocked by a set of progress events. */
export function codexFromEvents(ev: ProgressEvent[]): string[] {
  const out = new Set<string>();
  for (const e of ev) {
    if (e.type === 'concept_discovered') out.add(e.concept);
    if (e.type === 'gaming_spotted') out.add(e.flag === 'free_riding' ? 'free_riding_flag' : e.flag);
    if (e.type === 'resignation') out.add('resignation');
    if (e.type === 'regulator') out.add('regulator');
    if (e.type === 'cap_hit') out.add('cap');
    if (e.type === 'no_gaming') out.add('clean_quarter');
  }
  return [...out].filter((id) => CODEX_IDS.includes(id));
}
