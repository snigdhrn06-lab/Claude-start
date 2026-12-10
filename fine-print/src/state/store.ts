import { create } from 'zustand';
import {
  createInitialState, simulateQuarter, DEFAULT_PLAN, DEFAULT_SEED, REFERENCE_PLANS, sanitisePlan, simulateRun,
  type GameState, type Metric, type Plan, type QuarterResult, type ReasonCode,
} from '../engine';
import { loadSaved, saveState, clearSaved, type Persisted } from './persistence';

export type Screen = 'intro' | 'briefing' | 'plan' | 'floor' | 'results' | 'investigate' | 'inspection' | 'postmortem' | 'report' | 'sandbox';
export type Source = 'ai' | 'scripted';

export interface Prediction { topBonus: string | null; trueDir: 'higher' | 'lower' | null; gamed: Metric | 'none' | null }
export interface TextLine { text: string; source: Source }
export interface ChatterLine { rmId: string; name: string; week: number; text: string; source: Source }
export interface InterviewEntry {
  quarter: number; rmId: string; question: string; evidence: boolean; reply: string; source: Source;
  disclosed: ReasonCode[]; mood: 'open' | 'guarded' | 'defensive';
}
export interface Criterion { id: string; label: string; score: number; quote: string | null; feedback: string }
export interface Feedback { criteria: Criterion[]; overall: string; source: Source }
export interface PostMortemState {
  step: number; // 0..2 = questions, 3 = reflection, 4 = done
  questions: TextLine[];
  answers: string[];
  responses: TextLine[];
  reflection: string;
  feedback: Feedback | null;
}
export interface SandboxRun { id: number; branch: number; plans: Plan[]; label: string }

export interface AppState extends Persisted {
  game: GameState;
  ai: { checked: boolean; available: boolean; userKey: string | null };
  notice: string | null;
  pending: Record<string, boolean>; // in-flight AI requests by key
  // actions
  startNew: (seed?: number) => void;
  goTo: (screen: Screen, viewQuarter?: number) => void;
  setDraft: (plan: Plan) => void;
  setPredicting: (on: boolean) => void;
  setPrediction: (p: Partial<Prediction>) => void;
  sign: () => void;
  finishFloor: () => void;
  nextFromResults: () => void;
  setInvestigateRm: (id: string) => void;
  addInterview: (e: InterviewEntry) => void;
  setChatter: (q: number, lines: ChatterLine[]) => void;
  setMemo: (m: TextLine) => void;
  setPostMortem: (p: Partial<PostMortemState>) => void;
  addSandboxRun: (r: Omit<SandboxRun, 'id'>) => void;
  clearSandbox: () => void;
  setAI: (a: Partial<AppState['ai']>) => void;
  setNotice: (n: string | null) => void;
  setPending: (key: string, on: boolean) => void;
  markCoachSeen: () => void;
}

export const currentQuarter = (s: Pick<AppState, 'plans'>) => s.plans.length; // last signed quarter
export const workingQuarter = (s: Pick<AppState, 'plans'>) => Math.min(4, s.plans.length + 1);

function emptyPersisted(seed: number): Persisted {
  return {
    version: 1,
    seed,
    screen: 'intro',
    viewQuarter: 0,
    plans: [],
    draft: { ...DEFAULT_PLAN, weights: { ...DEFAULT_PLAN.weights } },
    predictions: [],
    predicting: false,
    floorDone: [],
    chatter: {},
    interviews: [],
    memo: null,
    postmortem: { step: 0, questions: [], answers: [], responses: [], reflection: '', feedback: null },
    sandbox: [],
    investigateRm: 'ananya',
    coachSeen: false,
    startedAt: 0,
  };
}

/** Rebuild the deterministic engine state from the signed plans. */
export function replay(seed: number, plans: Plan[]): GameState {
  let g = createInitialState(seed);
  for (const p of plans) g = simulateQuarter(g, p).next;
  return g;
}

function readUrl(): { seed: number | null; demo: boolean } {
  if (typeof window === 'undefined') return { seed: null, demo: false };
  const u = new URLSearchParams(window.location.search);
  const s = u.get('seed');
  const seed = s && /^\d{1,9}$/.test(s) ? Number(s) : null;
  return { seed, demo: u.get('demo') === '1' };
}

function demoState(seed: number): Persisted {
  const base = emptyPersisted(seed);
  const plan = sanitisePlan(REFERENCE_PLANS.statusQuo);
  return {
    ...base,
    screen: 'results',
    viewQuarter: 1,
    plans: [plan],
    draft: plan,
    predictions: [{ topBonus: 'meera', trueDir: 'higher', gamed: 'premium' }],
    floorDone: [true, true],
    coachSeen: true,
  };
}

function initial(): { persisted: Persisted; notice: string | null } {
  const url = readUrl();
  if (url.demo) return { persisted: demoState(url.seed ?? DEFAULT_SEED), notice: 'Demo mode: a status-quo Q1 has been played for you.' };
  const saved = loadSaved();
  if (url.seed !== null && (!saved.state || saved.state.seed !== url.seed)) {
    return { persisted: emptyPersisted(url.seed), notice: saved.state ? `Started a fresh run with seed ${url.seed}.` : null };
  }
  if (saved.state) return { persisted: { ...saved.state, screen: 'intro' }, notice: null };
  return { persisted: emptyPersisted(DEFAULT_SEED), notice: saved.corrupted ? 'Your saved run could not be read and was discarded.' : null };
}

const init = initial();
let initialGame: GameState;
try {
  initialGame = replay(init.persisted.seed, init.persisted.plans);
} catch {
  init.persisted = emptyPersisted(init.persisted.seed);
  init.notice = 'Your saved run could not be replayed and was discarded.';
  initialGame = replay(init.persisted.seed, []);
}

export const useStore = create<AppState>()((set, get) => ({
  ...init.persisted,
  game: initialGame,
  ai: { checked: false, available: false, userKey: null },
  notice: init.notice,
  pending: {},

  startNew: (seed) => {
    const s = seed ?? get().seed ?? DEFAULT_SEED;
    const p = emptyPersisted(s);
    set({ ...p, screen: 'briefing', game: replay(s, []), startedAt: 1, notice: null });
  },

  goTo: (screen, viewQuarter) => set((st) => ({ screen, viewQuarter: viewQuarter ?? st.viewQuarter, predicting: false })),

  setDraft: (plan) => set({ draft: plan }),
  setPredicting: (on) => set({ predicting: on }),
  setPrediction: (p) => set((st) => {
    const q = workingQuarter(st) - 1;
    const preds = [...st.predictions];
    preds[q] = { topBonus: null, trueDir: null, gamed: null, ...(preds[q] ?? {}), ...p };
    return { predictions: preds };
  }),

  sign: () => {
    const st = get();
    if (st.plans.length >= 4) return;
    const plan = sanitisePlan(st.draft);
    const { next } = simulateQuarter(st.game, plan);
    set({ plans: [...st.plans, plan], game: next, screen: 'floor', viewQuarter: next.quarter, predicting: false });
  },

  finishFloor: () => set((st) => {
    const fd = [...st.floorDone];
    fd[st.plans.length] = true;
    return { floorDone: fd, screen: 'results', viewQuarter: st.plans.length };
  }),

  nextFromResults: () => {
    const st = get();
    const q = st.plans.length;
    if (q === 3 && st.screen !== 'inspection') { set({ screen: 'inspection', viewQuarter: 3 }); return; }
    if (q >= 4) { set({ screen: 'postmortem' }); return; }
    set({ screen: 'plan', draft: sanitisePlan(st.plans[q - 1] ?? st.draft), viewQuarter: q, predicting: false });
  },

  setInvestigateRm: (id) => set({ investigateRm: id }),
  addInterview: (e) => set((st) => ({ interviews: [...st.interviews, e] })),
  setChatter: (q, lines) => set((st) => ({ chatter: { ...st.chatter, [q]: lines } })),
  setMemo: (m) => set({ memo: m }),
  setPostMortem: (p) => set((st) => ({ postmortem: { ...st.postmortem, ...p } })),
  addSandboxRun: (r) => set((st) => ({ sandbox: [...st.sandbox.slice(-5), { ...r, id: (st.sandbox.at(-1)?.id ?? 0) + 1 }] })),
  clearSandbox: () => set({ sandbox: [] }),
  setAI: (a) => set((st) => ({ ai: { ...st.ai, ...a } })),
  setNotice: (n) => set({ notice: n }),
  setPending: (key, on) => set((st) => ({ pending: { ...st.pending, [key]: on } })),
  markCoachSeen: () => set({ coachSeen: true }),
}));

// Save after every state change (inputs only; the engine state is replayed).
useStore.subscribe((st) => {
  if (st.startedAt === 0 && st.plans.length === 0 && st.screen === 'intro') return;
  saveState(st);
});

export function hasSavedRun(): boolean {
  const s = loadSaved().state;
  return !!s && (s.plans.length > 0 || s.startedAt > 0);
}

export function resetRun() {
  clearSaved();
}

// ---------- Derived helpers ----------

export function results(st: Pick<AppState, 'game'>): QuarterResult[] {
  return st.game.results;
}

export interface PredictionScore { topBonus: boolean; trueDir: boolean; gamed: boolean; correct: number }

export function topBonusIds(r: QuarterResult): string[] {
  const max = Math.max(...r.rms.map((x) => x.bonus));
  return r.rms.filter((x) => Math.abs(x.bonus - max) < 1e-6).map((x) => x.rmId);
}

export function scorePrediction(p: Prediction | null | undefined, r: QuarterResult, prevTrue: number): PredictionScore | null {
  if (!p) return null;
  const top = topBonusIds(r);
  const topBonus = !!p.topBonus && top.includes(p.topBonus);
  const dir = r.desk.trueValue >= prevTrue ? 'higher' : 'lower';
  const trueDir = p.trueDir === dir;
  const flagged = new Set(r.gamingFlags.map((f) => f.metric));
  const gamed = p.gamed === 'none' ? flagged.size === 0 : !!p.gamed && flagged.has(p.gamed);
  return { topBonus, trueDir, gamed, correct: Number(topBonus) + Number(trueDir) + Number(gamed) };
}

export function prevTrueValue(game: GameState, q: number): number {
  return q <= 1 ? game.baseline.trueValue : game.results[q - 2].desk.trueValue;
}

export function referenceTotals(seed: number) {
  const sq = REFERENCE_PLANS.statusQuo, th = REFERENCE_PLANS.theoryInformed;
  return {
    statusQuo: simulateRun([sq, sq, sq, sq], seed),
    theoryInformed: simulateRun([th, th, th, th], seed),
  };
}

export const DEFAULT_RM = 'ananya';
export { DEFAULT_SEED };
