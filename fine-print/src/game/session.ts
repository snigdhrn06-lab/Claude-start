// Autosaved state for one designed quarter (tutorial, chapters 2–4, Daily Desk).
// Results are never stored: they are recomputed from the signed plan, so saves stay tiny and honest.
import { create } from 'zustand';
import type { Metric, Plan } from '../engine';
import type { InterviewEntry } from '../state/store';

export type GStep = 'plan' | 'predict' | 'run' | 'reveal' | 'dig';
export interface QPrediction { topBonus: string | null; dir: 'up' | 'down' | null; gamed: Metric | 'none' | null }
export interface QSession {
  step: GStep;
  maxStep: GStep;
  plan: Plan;
  past: Plan[];
  future: Plan[];
  mode: 'simple' | 'pro';
  prediction: QPrediction;
  signed: Plan | null;
  whispers: string[];
  usedUndo: boolean;
  interviews: InterviewEntry[];
  recorded: boolean;
}
export const ORDER: GStep[] = ['plan', 'predict', 'run', 'reveal', 'dig'];
const KEY = 'fp-sessions-v1';

function load(): Record<string, QSession> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
}

export const fresh = (plan: Plan): QSession => ({
  step: 'plan', maxStep: 'plan', plan, past: [], future: [], mode: 'simple',
  prediction: { topBonus: null, dir: null, gamed: null }, signed: null, whispers: [], usedUndo: false, interviews: [], recorded: false,
});

interface Store {
  sessions: Record<string, QSession>;
  ensure: (id: string, start: Plan) => QSession;
  update: (id: string, patch: Partial<QSession>) => void;
  setPlan: (id: string, plan: Plan, commit?: boolean) => void;
  undo: (id: string) => void;
  redo: (id: string) => void;
  go: (id: string, step: GStep) => void;
  reset: (id: string, start: Plan) => void;
}

const later = (a: GStep, b: GStep) => (ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b);

export const useSessions = create<Store>()((set, get) => ({
  sessions: load(),
  ensure: (id, start) => {
    const s = get().sessions[id];
    if (s) return s;
    const n = fresh(start);
    set((st) => ({ sessions: { ...st.sessions, [id]: n } }));
    return n;
  },
  update: (id, patch) => set((st) => ({ sessions: { ...st.sessions, [id]: { ...st.sessions[id], ...patch } } })),
  setPlan: (id, plan, commit = true) => set((st) => {
    const s = st.sessions[id];
    if (!s || s.signed) return st;
    const past = commit ? [...s.past, s.plan].slice(-40) : s.past;
    return { sessions: { ...st.sessions, [id]: { ...s, plan, past, future: commit ? [] : s.future } } };
  }),
  undo: (id) => set((st) => {
    const s = st.sessions[id];
    if (!s || s.signed || !s.past.length) return st;
    return { sessions: { ...st.sessions, [id]: { ...s, plan: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.plan, ...s.future], usedUndo: true } } };
  }),
  redo: (id) => set((st) => {
    const s = st.sessions[id];
    if (!s || s.signed || !s.future.length) return st;
    return { sessions: { ...st.sessions, [id]: { ...s, plan: s.future[0], future: s.future.slice(1), past: [...s.past, s.plan] } } };
  }),
  go: (id, step) => set((st) => {
    const s = st.sessions[id];
    return { sessions: { ...st.sessions, [id]: { ...s, step, maxStep: later(s.maxStep, step) } } };
  }),
  reset: (id, start) => set((st) => ({ sessions: { ...st.sessions, [id]: fresh(start) } })),
}));

if (typeof window !== 'undefined') {
  useSessions.subscribe((s) => { try { localStorage.setItem(KEY, JSON.stringify(s.sessions)); } catch { /* ignore */ } });
}
