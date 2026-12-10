import type { ConceptId } from './types.js';

/** Shown only after the effect has happened in the student's own run. */
export const CONCEPTS: Record<ConceptId, { name: string; plain: string; margin: string; source: string }> = {
  multitasking: {
    name: 'The multitasking problem',
    plain: 'When only some parts of a job are measured, strong pay on those parts pulls effort away from the rest.',
    margin: 'This is the multitasking problem.',
    source: 'Holmström & Milgrom (1991); Kerr (1975)',
  },
  displacement: {
    name: 'Gaming is displaced, not destroyed',
    plain: 'Closing one loophole moves effort to the next cheapest way of scoring, not back to real work.',
    margin: 'Closing a loophole moved the gaming somewhere else.',
    source: 'Holmström & Milgrom (1991)',
  },
  goodhart: {
    name: "Goodhart's law",
    plain: 'Once a measure becomes a target, it stops being a good measure.',
    margin: "This pattern has a name: Goodhart's law.",
    source: 'Goodhart (1975); Campbell (1979)',
  },
  crowding_out: {
    name: 'Motivation crowding-out',
    plain: 'Strong pay-for-performance can replace people’s own reasons for doing good work rather than add to them.',
    margin: 'Pay power crowded out intrinsic motivation.',
    source: 'Frey & Jegen (2001)',
  },
  timing_games: {
    name: 'Timing games under nonlinear pay',
    plain: 'Kinks in the payout curve (cliffs, caps, accelerators) reward moving sales between periods.',
    margin: 'Kinks in pay create kinks in effort.',
    source: 'Oyer (1998)',
  },
  ratchet: {
    name: 'The ratchet effect',
    plain: 'If beating a target raises the next one, people hold back to protect next period’s target.',
    margin: 'This is the ratchet effect.',
    source: 'Weitzman (1980)',
  },
  free_riding: {
    name: 'Free-riding in teams',
    plain: 'When pay depends on the team total, each person bears all of their effort cost and gets 1/N of the result.',
    margin: 'The 1/N problem: team pay invites free-riding.',
    source: 'Holmström (1982)',
  },
  sorting: {
    name: 'Sorting and selection',
    plain: 'Pay design also decides who stays: strong performers leave when they can earn more elsewhere.',
    margin: 'Pay design decides who works for you.',
    source: 'Lazear (2000)',
  },
  delayed_cost: {
    name: 'Delayed feedback',
    plain: 'Costs of today’s choices arrive quarters later, so this quarter’s numbers flatter the plan.',
    margin: 'The bill for this quarter has not arrived yet.',
    source: 'Sterman (1989)',
  },
  regulatory_penalty: {
    name: 'Monitoring versus incentives',
    plain: 'Detection is a cost, but so is not detecting: unpriced conduct risk comes due all at once.',
    margin: 'Unmonitored risk is priced eventually, by someone else.',
    source: 'Holmström (1979); malus and clawback practice',
  },
};
