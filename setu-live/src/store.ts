import { create } from 'zustand';
import type { JudgeData } from './sim/world';
import { DEFAULT_SCALE, DEFAULT_SEED } from './config';

export type Mode = 'experience' | 'console' | 'sandbox' | 'evidence';
const MODES: Mode[] = ['experience', 'console', 'sandbox', 'evidence'];
export type Role = 'analyst' | 'hub' | 'agent' | 'sunita';

interface State {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  progress: { stage: string; frac: number; counters: Record<string, number> };
  data: JudgeData | null;
  simMode: 'worker' | 'main';
  seed: number;
  scale: number;
  mode: Mode;
  role: Role;
  month: number;
  focusAccount: number | null;
  focusAgent: number | null;
  presenter: boolean;
  /** set when the experience sends the viewer to the console, so the console can offer a way back */
  expReturn: boolean;
  explorePulse: number;
  set: (p: Partial<State>) => void;
}

const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');

export const useApp = create<State>((set) => ({
  status: 'loading',
  error: null,
  progress: { stage: 'Starting', frac: 0, counters: {} },
  data: null,
  simMode: 'worker',
  seed: Number(params.get('seed') ?? localStorage.getItem('setu.seed') ?? DEFAULT_SEED) || DEFAULT_SEED,
  scale: Number(params.get('scale') ?? localStorage.getItem('setu.scale') ?? DEFAULT_SCALE) || DEFAULT_SCALE,
  // ?mode=judge is kept as an alias so older links still open the experience
  mode: ((m) => (m === 'judge' ? 'experience' : MODES.includes(m as Mode) ? (m as Mode) : 'experience'))(params.get('mode')),
  role: 'analyst',
  month: 31,
  focusAccount: null,
  focusAgent: null,
  presenter: false,
  expReturn: false,
  explorePulse: 0,
  set: (p) => set(p),
}));
