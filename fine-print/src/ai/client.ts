// Browser-side AI client. Talks only to /api/ai. Every response is schema-validated,
// number-guarded and disclosure-guarded; anything that fails twice falls back to labelled scripted text.
import type { z } from 'zod';
import type { AITask } from './prompts';
import { ChatterSchema, ClassifySchema, CoachSchema, FeedbackSchema, HelpSchema, MemoSchema, RecapSchema, ReplySchema } from './schemas';
import { capWords, disclosureGuard, isExactQuote, numberGuard } from './guards';
import { buildRMFacts, evidencePack, memoFacts, releaseReasons, type RMFacts } from './facts';
import { chatterFallback, coachFollowUp, CRITERIA_LABELS, feedbackFallback, interviewFallback, memoFallback, postMortemQuestions } from './fallbacks';
import type { GameState, QuarterResult, ReasonCode } from '../engine';
import type { ChatterLine, Feedback, InterviewEntry, TextLine } from '../state/store';

const SESSION = Math.random().toString(36).slice(2, 12);
let userKey: string | null = null;
export function setUserKey(k: string | null) { userKey = k && k.trim() ? k.trim() : null; }

export async function checkHealth(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch('/api/ai', { signal: ctrl.signal, headers: userKey ? { 'x-user-key': userKey } : {} });
    clearTimeout(t);
    if (!r.ok) return false;
    const j = await r.json();
    return j.available === true;
  } catch {
    return false;
  }
}

function extractJson(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('no JSON object in response');
  return JSON.parse(text.slice(start, end + 1));
}

/**
 * One AI call with validation. `validate` returns an error message or null.
 * Invalid → one retry with the error appended → null (caller falls back).
 */
async function callAI<T>(task: AITask, payload: Record<string, unknown>, schema: z.ZodType<T>, validate: (v: T) => string | null): Promise<T | null> {
  let retryError: string | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12_000);
      const r = await fetch('/api/ai', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'x-session-id': SESSION, ...(userKey ? { 'x-user-key': userKey } : {}) },
        body: JSON.stringify({ task, payload: retryError ? { ...payload, retry_error: retryError } : payload }),
      });
      clearTimeout(timer);
      if (!r.ok) return null;
      const j = await r.json();
      if (!j.available || j.error || typeof j.text !== 'string') return null;
      const parsed = schema.safeParse(extractJson(j.text));
      if (!parsed.success) { retryError = `JSON did not match the schema: ${parsed.error.issues[0]?.message ?? 'invalid'}`; continue; }
      const err = validate(parsed.data);
      if (err) { retryError = err; continue; }
      return parsed.data;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return null;
      retryError = 'Response was not valid JSON.';
    }
  }
  return null;
}

const numErr = (text: string, allowed: number[]) => {
  const bad = numberGuard(text, allowed);
  return bad.length ? `It used numbers not in allowed_numbers: ${bad.join(', ')}.` : null;
};

// ---------------- Chatter ----------------

export async function generateChatter(game: GameState, res: QuarterResult, aiOn: boolean): Promise<ChatterLine[]> {
  const out: ChatterLine[] = [];
  const weeks = [3, 5, 7, 9, 11, 13];
  await Promise.all(res.rms.map(async (rm, i) => {
    const facts = buildRMFacts(game, res, rm.rmId)!;
    const openFacts = { ...facts, reasons: facts.reasons.filter((r) => r.disclosure === 'open') };
    let line: string | null = null;
    if (aiOn) {
      const v = await callAI('chatter', { name: rm.name, voice: facts.persona.voice, facts: openFacts }, ChatterSchema, (x) => {
        if (x.line.length > 140) return 'Line longer than 140 characters.';
        return numErr(x.line, facts.allowed_numbers);
      });
      line = v?.line ?? null;
    }
    out.push({ rmId: rm.rmId, name: rm.name, week: weeks[i % weeks.length], text: line ?? chatterFallback(facts, game.seed + i), source: line ? 'ai' : 'scripted' });
  }));
  return out.sort((a, b) => a.week - b.week);
}

// ---------------- Interviews ----------------

const TOPIC_WORDS: Record<string, RegExp> = {
  accounts: /account|ghost|zero.?balance|empty|open(ed|ing)/i,
  customers: /product|sell|sold|policy|policies|premium|client|customer|commission|push|unsuit/i,
  service: /servic|review|existing|follow.?up|visit|book/i,
  timing: /timing|quarter.?end|next quarter|hold|held|defer|pull|early|late|week|sandbag/i,
  pay: /pay|bonus|salary|target|cap|cliff|ratchet|incentive|scheme|plan|money|earn/i,
  team: /team|colleague|refer|help|pool|share/i,
};

/** Deterministic topic classifier used when AI is off (and as a cross-check for chips). */
export function classifyLocally(question: string, evidenceRef: string | null) {
  const topics = Object.entries(TOPIC_WORDS).filter(([, re]) => re.test(question)).map(([t]) => t);
  return { topics: topics.length ? topics : ['other'], cites_evidence: !!evidenceRef, evidence_ref: evidenceRef };
}

export async function interview(game: GameState, res: QuarterResult, rmId: string, question: string, evidenceRef: string | null, aiOn: boolean, chipTopic?: string): Promise<InterviewEntry> {
  const facts = buildRMFacts(game, res, rmId)!;
  const evidenceList = Object.entries(facts.evidence).map(([key, value]) => ({ key, value }));
  let cls = chipTopic ? { topics: [chipTopic], cites_evidence: !!evidenceRef, evidence_ref: evidenceRef } : classifyLocally(question, evidenceRef);
  let source: 'ai' | 'scripted' = 'scripted';
  if (aiOn && !chipTopic) {
    const c = await callAI('classify', { question, evidence: evidenceList }, ClassifySchema, (x) =>
      x.cites_evidence && x.evidence_ref && !(x.evidence_ref in facts.evidence) ? 'evidence_ref must be one of the provided evidence keys.' : null);
    if (c) cls = { topics: c.topics, cites_evidence: c.cites_evidence || !!evidenceRef, evidence_ref: evidenceRef ?? c.evidence_ref };
  }
  // Gate (code, not AI)
  const released = releaseReasons(facts, cls.topics, cls.cites_evidence, cls.evidence_ref);
  if (aiOn) {
    const releasedFacts: Partial<RMFacts> = {
      ...facts,
      reasons: facts.reasons.filter((r) => released.includes(r.code)),
      evidence: cls.evidence_ref && facts.evidence[cls.evidence_ref] ? { [cls.evidence_ref]: facts.evidence[cls.evidence_ref] } : {},
    };
    const r = await callAI('reply', { name: facts.rm, voice: facts.persona.voice, question, facts: releasedFacts, allowed_numbers: facts.allowed_numbers }, ReplySchema, (x) => {
      const bad = disclosureGuard(x.disclosed_codes, released);
      if (bad.length) return `disclosed_codes included codes that were not released: ${bad.join(', ')}.`;
      if (!capWords(x.reply, 90)) return 'Reply longer than 90 words.';
      return numErr(x.reply, facts.allowed_numbers);
    });
    if (r) {
      source = 'ai';
      return { quarter: res.quarter, rmId, question, evidence: !!evidenceRef, reply: r.reply, source, disclosed: r.disclosed_codes as ReasonCode[], mood: r.mood };
    }
  }
  const fb = interviewFallback(facts, released, cls.topics, cls.evidence_ref);
  return { quarter: res.quarter, rmId, question, evidence: !!evidenceRef, reply: fb.reply, source, disclosed: fb.disclosed, mood: fb.mood };
}

// ---------------- Inspection memo ----------------

export async function inspectionMemo(res: QuarterResult, aiOn: boolean): Promise<TextLine> {
  if (aiOn) {
    const facts = memoFacts(res);
    const m = await callAI('memo', facts, MemoSchema, (x) => (!capWords(x.memo, 160) ? 'Memo longer than 160 words.' : numErr(x.memo, facts.allowed_numbers)));
    if (m) return { text: m.memo, source: 'ai' };
  }
  return { text: memoFallback(res), source: 'scripted' };
}

// ---------------- Post-mortem ----------------

export async function coachQuestion(game: GameState, step: number, answers: string[], aiOn: boolean): Promise<TextLine> {
  const bank = postMortemQuestions(game);
  if (aiOn) {
    const pack = evidencePack(game);
    const c = await callAI('coach', { evidence: pack, previous_answers: answers, question_number: step + 1, allowed_numbers: pack.allowed_numbers }, CoachSchema,
      (x) => (!capWords(x.question, 60) ? 'Question longer than 60 words.' : numErr(x.question, pack.allowed_numbers)));
    if (c) return { text: c.question, source: 'ai' };
  }
  return { text: bank[step] ?? bank[bank.length - 1], source: 'scripted' };
}

export async function coachResponse(game: GameState, step: number, question: string, answer: string, aiOn: boolean): Promise<TextLine> {
  if (aiOn) {
    const pack = evidencePack(game);
    const c = await callAI('coach', { evidence: pack, question, student_answer: answer, mode: 'follow_up: ask one short follow-up or point to one piece of evidence; never give the answer', allowed_numbers: pack.allowed_numbers }, CoachSchema,
      (x) => (!capWords(x.question, 60) ? 'Longer than 60 words.' : numErr(x.question, [...pack.allowed_numbers, ...extractAnswerNumbers(answer)])));
    if (c) return { text: c.question, source: 'ai' };
  }
  return { text: coachFollowUp(answer, step), source: 'scripted' };
}

function extractAnswerNumbers(a: string): number[] {
  return (a.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}

export async function reflectionFeedback(game: GameState, reflection: string, aiOn: boolean): Promise<Feedback> {
  const checklist = feedbackFallback(reflection);
  if (aiOn) {
    const pack = evidencePack(game);
    const allowed = [...pack.allowed_numbers, ...extractAnswerNumbers(reflection)];
    const f = await callAI('feedback', { evidence: pack, reflection, allowed_numbers: allowed }, FeedbackSchema, (x) => {
      const ids = x.criteria.map((c) => c.id).sort().join(',');
      if (ids !== Object.keys(CRITERIA_LABELS).sort().join(',')) return 'criteria ids must be names_mechanism, links_clause, uses_evidence, design_tradeoff.';
      for (const c of x.criteria) { const e = numErr(c.feedback, allowed); if (e) return e; }
      return numErr(x.overall, allowed);
    });
    if (f) {
      // Every quote must be an exact substring of the reflection; otherwise drop it and fall back to the checklist score.
      const criteria = f.criteria.map((c) => {
        const fb = checklist.criteria.find((k) => k.id === c.id)!;
        const quoteOk = c.quote === null || isExactQuote(c.quote, reflection);
        return quoteOk
          ? { id: c.id, label: CRITERIA_LABELS[c.id], score: c.score, quote: c.quote, feedback: c.feedback }
          : { id: c.id, label: CRITERIA_LABELS[c.id], score: Math.min(c.score, fb.score), quote: null, feedback: c.feedback };
      });
      return { criteria, overall: f.overall, source: 'ai' };
    }
  }
  return { ...checklist, source: 'scripted' };
}

// ---------------- Help assistant ----------------

export interface HelpDoc { id: string; title: string; body: string }

/** Local fallback: rank articles by shared words. Always available, labelled Scripted. */
export function searchHelp(question: string, docs: HelpDoc[]): HelpDoc[] {
  const words = question.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const score = (d: HelpDoc) => words.reduce((a, w) => a + (d.title.toLowerCase().includes(w) ? 3 : 0) + (d.body.toLowerCase().includes(w) ? 1 : 0), 0);
  return docs.map((d) => [d, score(d)] as const).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([d]) => d);
}

export async function askHelp(question: string, docs: HelpDoc[], aiOn: boolean): Promise<{ answer: string; ids: string[]; source: 'ai' | 'scripted' }> {
  const hits = searchHelp(question, docs);
  if (aiOn) {
    const ctx = (hits.length ? hits : docs.slice(0, 6)).map((d) => ({ id: d.id, title: d.title, body: d.body.slice(0, 600) }));
    const r = await callAI('help', { question: question.slice(0, 400), articles: ctx }, HelpSchema, (x) => (capWords(x.answer, 80) ? null : 'Answer longer than 80 words.'));
    if (r) return { answer: r.answer, ids: r.article_ids.filter((id) => docs.some((d) => d.id === id)), source: 'ai' };
  }
  if (!hits.length) return { answer: 'I couldn’t find that in the help articles. Try the glossary below, or browse the topics.', ids: [], source: 'scripted' };
  return { answer: hits[0].body.split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.'), ids: hits.map((h) => h.id), source: 'scripted' };
}

// ---------------- Season recap note ----------------

export interface RecapFacts { total: number; quarters: number[]; mvp: string; gamer: string; gamerHow: string; concepts: string[] }

export function recapFallback(f: RecapFacts): string {
  const best = f.quarters.indexOf(Math.max(...f.quarters)) + 1;
  return `Q${best} was your strongest quarter, and ${f.mvp} carried the desk. Watch ${f.gamer} next time: ${f.gamerHow}. ${f.concepts.length ? `You met ${f.concepts[0].toLowerCase()} first-hand.` : ''}`.trim();
}

export async function recapNote(f: RecapFacts, aiOn: boolean): Promise<TextLine> {
  const allowed = [f.total, ...f.quarters].map((x) => Math.round(x * 10) / 10);
  if (aiOn) {
    const r = await callAI('recap_feedback', { ...f, allowed_numbers: allowed }, RecapSchema, (x) => (capWords(x.note, 60) ? numErr(x.note, allowed) : 'Note longer than 60 words.'));
    if (r) return { text: r.note, source: 'ai' };
  }
  return { text: recapFallback(f), source: 'scripted' };
}
