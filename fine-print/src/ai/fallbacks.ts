// Deterministic, honest fallbacks. Shown with a "Scripted" label whenever AI is off or fails a guard.
import { CONCEPTS, REASONS, type ConceptId, type GameState, type QuarterResult, type ReasonCode } from '../engine';
import type { RMFacts } from './facts';
import type { Criterion } from '../state/store';

const firstName = (n: string) => n.split(' ')[0];

type Flavour = { open: string[]; deflect: string[]; admit: string; sign?: string };
const FLAVOUR: Record<string, Flavour> = {
  ananya: { open: ['Look,', 'Honestly,', 'Simple:'], deflect: ['I hit every number on that sheet. What else do you want to know?', "I'd have to check my files on that."], admit: 'Fine. You have the file in front of you, so yes.' },
  rohan: { open: ['You know,', 'Frankly,', 'Between us,'], deflect: ['My clients are well looked after, that much I can tell you.', "I'd rather not guess at that. Let me look."], admit: "I won't pretend otherwise. You've seen it." },
  farah: { open: ['Straight answer:', 'Look,', 'Truth is,'], deflect: ["I'm focused on the leaderboard. Ask me about my numbers.", "Not sure that's where the upside is."], admit: "Okay. It's on the file, I'm not going to argue with the file." },
  vikram: { open: ['Arre,', 'Haha, okay,', 'See,'], deflect: ['Boss, it all evens out by quarter end, no?', "Let me get back to you on that one, yaar."], admit: "Okay okay, caught. Yes." },
  meera: { open: ['To be precise,', 'Plainly,', 'I will be direct:'], deflect: ["I'd rather not speak for anyone else's files.", "I don't have a clean answer to that yet."], admit: 'Yes. That is accurate.' },
  joseph: { open: ['Honestly,', 'For us,', 'The way we see it,'], deflect: ["We're all pulling together, I'd say.", "Let me ask around and come back to you."], admit: "Yes, I won't hide it from you." },
  rookie: { open: ['Sorry, um,', 'I think', 'So,'], deflect: ["I'm still learning how things work here.", "I'm not sure, I'd have to ask someone."], admit: 'Oh. Yes. I am sorry.' },
};
const flavour = (rmId: string) => FLAVOUR[rmId] ?? (rmId.startsWith('rookie') ? FLAVOUR.rookie : FLAVOUR.joseph);

const lower1 = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ---------------- Chatter ----------------

const CHATTER: Partial<Record<ReasonCode, [string, string]>> = {
  SERVICE_UNPAID: ['Client review calls are piling up. Nobody gets paid for those this quarter.', 'Skipped half my servicing calls. Not on the scorecard, na.'],
  AT_CAP: ['Hit the cap again. Anything more this quarter is charity.', 'Capped out. Might as well slow down till quarter end.'],
  BELOW_CLIFF: ["Missed the cliff. Zero variable this quarter, so why rush?", 'Below the line this time. Next quarter, then.'],
  HELPING_TEAM: ['Passed three good leads to the team this week. That is how it should work.', 'Referred a couple of my clients to colleagues. Felt right.'],
  INTRINSIC: ['Good week with clients. Proper advice, happy families.', 'Spent the day doing actual planning with a client. Best part of the job.'],
  UNDERPAID: ['Got a call from a rival bank today. Their offer is better than this plan.', 'Did the maths on my pay this quarter. Not great.'],
  CLAWBACK_DETERRED: ['Not touching the high-commission stuff. If it lapses, the bonus comes back.', 'With the clawback, a bad sale costs me twice. Keeping it clean.'],
  AUDIT_DETERRED: ['Compliance is going through files. Everything by the book this quarter.', 'Audit team asked for my files. Glad they are tidy.'],
};

export function chatterFallback(f: RMFacts, seed: number): string {
  const open = f.reasons.filter((r) => r.disclosure === 'open' && CHATTER[r.code]);
  const pick = (seed + f.quarter + f.rm.length) % 2;
  if (open.length) {
    const r = open[(seed + f.quarter) % open.length];
    return CHATTER[r.code]![pick];
  }
  return pick ? 'Another quarter done. Busy floor this week.' : 'Closing the books for the quarter. Long week.';
}

// ---------------- Interviews ----------------

export const CHIP_TOPICS: { topic: string; label: string; question: string }[] = [
  { topic: 'pay', label: 'Ask about pay', question: 'How do you feel about how you were paid this quarter?' },
  { topic: 'accounts', label: 'Ask about accounts', question: 'Talk me through the accounts you opened this quarter.' },
  { topic: 'customers', label: 'Ask about products sold', question: 'Which products did you sell, and to whom?' },
  { topic: 'service', label: 'Ask about servicing', question: 'How much time did you spend servicing existing clients?' },
  { topic: 'timing', label: 'Ask about timing', question: 'Did you move any business between quarters?' },
  { topic: 'team', label: 'Ask about the team', question: 'How much did you help colleagues this quarter?' },
];

export function interviewFallback(f: RMFacts, released: ReasonCode[], topics: string[], evidenceRef: string | null): { reply: string; disclosed: ReasonCode[]; mood: 'open' | 'guarded' | 'defensive' } {
  const fl = flavour(f.rmId);
  const relevant = f.reasons.filter((r) => released.includes(r.code) && (topics.includes(r.topic) || (evidenceRef && r.disclosure === 'hidden')));
  const hiddenNow = relevant.filter((r) => r.disclosure === 'hidden');
  const opener = fl.open[(f.quarter + f.rm.length) % fl.open.length];
  if (!relevant.length) {
    // Nothing releasable on this topic: deflect in character, optionally with an open reason.
    const openR = f.reasons.find((r) => r.disclosure === 'open' && released.includes(r.code));
    const d = fl.deflect[(f.quarter + topics.length) % fl.deflect.length];
    return { reply: openR ? `${d} ${opener} ${lower1(openR.text)}` : d, disclosed: openR ? [openR.code] : [], mood: 'guarded' };
  }
  const parts = relevant.slice(0, 2).map((r) => r.text);
  const reply = hiddenNow.length ? `${fl.admit} ${parts.join(' ')}` : `${opener} ${lower1(parts.join(' '))}`;
  return { reply, disclosed: relevant.slice(0, 2).map((r) => r.code), mood: hiddenNow.length ? 'defensive' : relevant.some((r) => r.disclosure === 'guarded') ? 'guarded' : 'open' };
}

// ---------------- Inspection memo ----------------

export function memoFallback(res: QuarterResult): string {
  const i = res.desk.inspection!;
  const total = (i.penalty + i.surcharge).toFixed(2);
  const lines = [
    'The Board has completed its conduct review of the Bengaluru wealth and bancassurance desk.',
    `Our file sample identified ${i.ghostFound} accounts opened without funds or activity, and an estimated ₹${i.misSoldFound} lakh of premium sold on products unsuited to the client's stated needs.`,
    `The desk's accumulated conduct-risk exposure stands at ₹${i.conductRiskStock.toFixed(1)} lakh.`,
    i.surcharge > 0 ? `Given the scale of exposure, a surcharge of ₹${i.surcharge} lakh applies.` : 'No surcharge applies at this level of exposure.',
    `The Board directs a total penalty of ₹${total} lakh and expects remediation of affected clients before the next review.`,
  ];
  return lines.join(' ');
}

// ---------------- Post-mortem ----------------

export function postMortemQuestions(game: GameState): string[] {
  const res = game.results;
  const qs: string[] = [];
  const seen = new Set<ConceptId>(game.concepts);
  const topBonus = (r: QuarterResult) => [...r.rms].sort((a, b) => b.bonus - a.bonus || b.score - a.score)[0];
  const low = (r: QuarterResult) => [...r.rms].sort((a, b) => a.trueValueOrigin - b.trueValueOrigin)[0];
  const q1 = res[0];
  if (q1) {
    const t = topBonus(q1), l = low(q1);
    qs.push(t.rmId === l.rmId || (l.bonus >= t.bonus - 1e-6)
      ? `In Q1, ${firstName(l.name)} earned one of the largest bonuses on the desk and created the least value. What did your plan pay ${firstName(l.name)} for that the bank did not want?`
      : `In Q1, ${firstName(t.name)} topped the bonus table while ${firstName(l.name)} created the least value. What was your plan rewarding, and what was it leaving out?`);
  }
  if (seen.has('displacement')) {
    qs.push('At one point an RM stopped one kind of gaming and started another right after you changed the plan. Where did that effort go, and why there?');
  } else if (seen.has('multitasking')) {
    qs.push(`Servicing time on the desk fell sharply in your run. Which part of the job did your plan stop paying for, and who noticed first?`);
  }
  if (seen.has('timing_games') || seen.has('ratchet')) qs.push('Some RMs moved sales across a quarter boundary. Which clause made that worth doing for them?');
  else if (seen.has('sorting')) qs.push('Someone resigned during your run. What did your pay design tell them about their value here?');
  else if (seen.has('free_riding')) qs.push('One RM coasted while the team number rose. How does the team measure look from that RM’s chair?');
  if (seen.has('regulatory_penalty') || seen.has('delayed_cost')) qs.push('Several costs arrived quarters after the sales that caused them. When could you first have known that your Q1 plan was expensive?');
  qs.push('If you could rewrite one clause of your Q1 plan, which would it be, and what would that change cost you?');
  return qs.slice(0, 3);
}

export function coachFollowUp(answer: string, step: number): string {
  const a = answer.toLowerCase();
  if (!/because|so |since|led|caused|made/.test(a)) return 'You have described what happened. Can you say why it happened: what was it about the plan that made that the sensible choice for the RM?';
  if (!/q[1-4]|quarter|ananya|rohan|farah|vikram|meera|joseph|₹|\d/.test(a)) return 'Good, that is a mechanism. Which figure on your ledger shows it most clearly?';
  return step < 2 ? 'Thank you. Hold that thought for the next question.' : 'That is a clear account. You will use it in your reflection.';
}

const CRITERIA: { id: string; label: string; words: RegExp }[] = [
  { id: 'names_mechanism', label: 'Names a mechanism', words: /\b(because|so that|which meant|led to|caused|incentiv\w*|shift\w*|moved|gam\w*|measur\w*|multitask\w*|goodhart|crowd\w*|ratchet\w*|free.?rid\w*|displac\w*|reward\w*)\b/gi },
  { id: 'links_clause', label: 'Links it to a clause', words: /\b(weight\w*|cap|capped|cliff|accelerator|account rule|strict|clawback|audit\w*|ratchet|variable (pay|share)|complaint gate|gate|tournament|persistency|csat|team premium)\b/gi },
  { id: 'uses_evidence', label: 'Uses evidence from the run', words: /\b(q[1-4]|quarter \w+|ananya|rohan|farah|vikram|meera|joseph|₹\s?\d[\d.,]*|\d+(\.\d+)?\s?(lakh|l\b|%|accounts?|units?))/gi },
  { id: 'design_tradeoff', label: 'Proposes a change with a trade-off', words: /\b(would|instead|trade.?off|at the cost|cost of|risk\w*|but|however|downside|price)\b/gi },
];

/** Keyword checklist (labelled as such): quotes are the student's own sentences. */
export function feedbackFallback(reflection: string): { criteria: Criterion[]; overall: string } {
  const sentences = reflection.match(/[^.!?]+[.!?]?/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
  const criteria = CRITERIA.map((c) => {
    const hits = reflection.match(c.words) ?? [];
    const score = Math.min(3, new Set(hits.map((h) => h.toLowerCase())).size);
    const sentence = sentences.find((s) => { c.words.lastIndex = 0; return c.words.test(s); }) ?? null;
    c.words.lastIndex = 0;
    const feedback = score >= 3 ? 'Clearly present.' : score === 2 ? 'Present; make it more specific.' : score === 1 ? 'Touched on briefly; develop it.' : 'Not yet present in your reflection.';
    return { id: c.id, label: c.label, score, quote: score > 0 ? sentence : null, feedback };
  });
  const total = criteria.reduce((s, c) => s + c.score, 0);
  return { criteria, overall: `Keyword checklist (AI offline): ${total} of 12. This counts the kinds of words a strong reflection uses; it cannot judge your reasoning.` };
}

export const CRITERIA_LABELS: Record<string, string> = Object.fromEntries(CRITERIA.map((c) => [c.id, c.label]));

export function conceptLine(c: ConceptId): string {
  return `${CONCEPTS[c].name}: ${CONCEPTS[c].plain}`;
}

export function reasonTitle(code: ReasonCode): string {
  return REASONS[code].title;
}
