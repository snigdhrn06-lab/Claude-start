import { sanitisePlan, type Plan } from '../engine';
import type { ChatterLine, InterviewEntry, PostMortemState, Prediction, SandboxRun, Screen, TextLine } from './store';

const KEY = 'fine-print-run-v1';

/** Everything saved to localStorage. The engine state itself is replayed from `plans`. */
export interface Persisted {
  version: 1;
  seed: number;
  screen: Screen;
  viewQuarter: number;
  plans: Plan[];
  draft: Plan;
  predictions: (Prediction | null)[];
  predicting: boolean;
  floorDone: boolean[];
  chatter: Record<number, ChatterLine[]>;
  interviews: InterviewEntry[];
  memo: TextLine | null;
  postmortem: PostMortemState;
  sandbox: SandboxRun[];
  investigateRm: string;
  coachSeen: boolean;
  startedAt: number;
}

const FIELDS: (keyof Persisted)[] = [
  'version', 'seed', 'screen', 'viewQuarter', 'plans', 'draft', 'predictions', 'predicting', 'floorDone', 'chatter',
  'interviews', 'memo', 'postmortem', 'sandbox', 'investigateRm', 'coachSeen', 'startedAt',
];

export function saveState(st: Persisted): void {
  try {
    const out: Record<string, unknown> = {};
    for (const f of FIELDS) out[f] = st[f];
    localStorage.setItem(KEY, JSON.stringify(out));
  } catch {
    /* storage full or unavailable: the game still runs */
  }
}

export function loadSaved(): { state: Persisted | null; corrupted: boolean } {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return { state: null, corrupted: false };
  }
  if (!raw) return { state: null, corrupted: false };
  try {
    const p = JSON.parse(raw) as Persisted;
    if (p.version !== 1 || typeof p.seed !== 'number' || !Array.isArray(p.plans) || p.plans.length > 4) throw new Error('bad shape');
    p.plans = p.plans.map((x) => sanitisePlan(x));
    p.draft = sanitisePlan(p.draft ?? {});
    p.predictions = Array.isArray(p.predictions) ? p.predictions : [];
    p.floorDone = Array.isArray(p.floorDone) ? p.floorDone : [];
    p.chatter = p.chatter && typeof p.chatter === 'object' ? p.chatter : {};
    p.interviews = Array.isArray(p.interviews) ? p.interviews : [];
    p.sandbox = Array.isArray(p.sandbox) ? p.sandbox.map((r) => ({ ...r, plans: r.plans.map((x) => sanitisePlan(x)) })) : [];
    p.postmortem = p.postmortem ?? { step: 0, questions: [], answers: [], responses: [], reflection: '', feedback: null };
    return { state: p, corrupted: false };
  } catch {
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    return { state: null, corrupted: true };
  }
}

export function clearSaved(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
