import { create } from 'zustand';
import type { JudgeData } from './sim/world';
import type { SceneCache } from './judge/scenes/types';
import { DEFAULT_SCALE, DEFAULT_SEED } from './config';

export type Mode = 'judge' | 'console' | 'sandbox' | 'evidence';
export type Role = 'analyst' | 'hub' | 'agent' | 'sunita';

export interface FilmReturn { cutId: string; t: number }

interface State {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  progress: { stage: string; frac: number; counters: Record<string, number> };
  data: JudgeData | null;
  cache: SceneCache | null;
  simMode: 'worker' | 'main';
  seed: number;
  scale: number;
  mode: Mode;
  role: Role;
  month: number;
  focusAccount: number | null;
  focusAgent: number | null;
  presenter: boolean;
  filmReturn: FilmReturn | null;
  explorePulse: number;
  set: (p: Partial<State>) => void;
}

const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');

export const useApp = create<State>((set) => ({
  status: 'loading',
  error: null,
  progress: { stage: 'Starting', frac: 0, counters: {} },
  data: null,
  cache: null,
  simMode: 'worker',
  seed: Number(params.get('seed') ?? localStorage.getItem('setu.seed') ?? DEFAULT_SEED) || DEFAULT_SEED,
  scale: Number(params.get('scale') ?? localStorage.getItem('setu.scale') ?? DEFAULT_SCALE) || DEFAULT_SCALE,
  mode: (params.get('mode') as Mode) ?? 'judge',
  role: 'analyst',
  month: 31,
  focusAccount: null,
  focusAgent: null,
  presenter: false,
  filmReturn: null,
  explorePulse: 0,
  set: (p) => set(p),
}));
