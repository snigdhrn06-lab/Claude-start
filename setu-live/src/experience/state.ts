import { create } from 'zustand';
import { CHAPTERS, LAST, lastStep } from './meta';

// Presentation state for The Setu Experience: where we are, what has been seen,
// how it is being walked through. Saved to localStorage so a refresh can resume.

export type Walk = 'presenter' | 'guided';
export interface Saved { chapter: number; step: number; completed: number[]; finished: boolean; walk: Walk }

const KEY = 'setu.experience.v1';
const clampCh = (n: number) => Math.max(0, Math.min(LAST, Math.floor(n) || 0));
const clampStep = (ch: number, s: number) => Math.max(0, Math.min(lastStep(ch), Math.floor(s) || 0));

export function readSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Saved>;
    if (typeof v.chapter !== 'number') return null;
    const chapter = clampCh(v.chapter);
    return {
      chapter,
      step: clampStep(chapter, v.step ?? 0),
      completed: Array.isArray(v.completed) ? v.completed.filter((n) => Number.isInteger(n) && n >= 0 && n <= LAST) : [],
      finished: !!v.finished,
      walk: v.walk === 'guided' ? 'guided' : 'presenter',
    };
  } catch {
    return null;
  }
}

/** Read #ch=3&s=1 (or ?ch=3&s=1) for direct chapter access. */
export function readLink(): { chapter: number; step: number } | null {
  if (typeof location === 'undefined') return null;
  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const q = new URLSearchParams(location.search);
  const ch = h.get('ch') ?? q.get('ch');
  if (ch === null || ch === '' || Number.isNaN(Number(ch))) return null;
  const chapter = clampCh(Number(ch));
  return { chapter, step: clampStep(chapter, Number(h.get('s') ?? q.get('s') ?? 0)) };
}

interface ExpState extends Saved {
  phase: 'opening' | 'show';
  playing: boolean;
  navOpen: boolean;
  help: boolean;
  /** bumps on replay so chapter components remount and redraw */
  nonce: number;
  /** direction of the last move, for transitions */
  dir: 1 | -1;
  saved: Saved | null;
  begin: () => void;
  resume: () => void;
  go: (chapter: number, step?: number) => void;
  setStep: (step: number) => void;
  next: () => void;
  prev: () => void;
  nextChapter: () => void;
  prevChapter: () => void;
  replay: () => void;
  restart: () => void;
  exit: () => void;
  setPlaying: (p: boolean) => void;
  toggle: (k: 'navOpen' | 'help' | 'playing') => void;
  setWalk: (w: Walk) => void;
}

function persist(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ chapter: s.chapter, step: s.step, completed: s.completed, finished: s.finished, walk: s.walk }));
  } catch {
    /* private mode: resume is simply unavailable */
  }
}

const withDone = (done: number[], ch: number) => (done.includes(ch) ? done : [...done, ch].sort((a, b) => a - b));

const initialSaved = typeof localStorage !== 'undefined' ? readSaved() : null;

export const useExp = create<ExpState>((set, get) => {
  /** move to (chapter, step) and save */
  const move = (chapter: number, step: number, extra: Partial<ExpState> = {}) => {
    const s = get();
    chapter = clampCh(chapter);
    step = clampStep(chapter, step);
    let completed = s.completed;
    // a chapter counts as seen when its last step is reached, or when the presenter moves past it
    if (step === lastStep(chapter)) completed = withDone(completed, chapter);
    if (chapter > s.chapter) completed = withDone(completed, s.chapter);
    const finished = s.finished || (chapter === LAST && step === lastStep(LAST));
    const dir: 1 | -1 = chapter > s.chapter || (chapter === s.chapter && step >= s.step) ? 1 : -1;
    const next = { chapter, step, completed, finished, walk: s.walk };
    persist(next);
    set({ ...next, dir, saved: next, ...extra });
  };

  return {
    chapter: 0,
    step: 0,
    completed: [],
    finished: false,
    walk: initialSaved?.walk ?? 'presenter',
    phase: 'opening',
    playing: false,
    navOpen: false,
    help: false,
    nonce: 0,
    dir: 1,
    saved: initialSaved,

    begin: () => {
      const walk = get().walk;
      set({ chapter: 0, step: 0, completed: [], finished: false, nonce: get().nonce + 1 });
      move(0, 0, { phase: 'show', playing: walk === 'guided', navOpen: false });
    },
    resume: () => {
      const s = get().saved;
      if (!s) return get().begin();
      set({ completed: s.completed, finished: s.finished, walk: s.walk, chapter: s.chapter, step: s.step });
      move(s.chapter, s.step, { phase: 'show', playing: false });
    },
    go: (chapter, step = 0) => move(chapter, step, { phase: 'show', nonce: get().nonce + (chapter === get().chapter && step === 0 ? 1 : 0) }),
    setStep: (step) => move(get().chapter, step),
    next: () => {
      const { chapter, step } = get();
      if (step < lastStep(chapter)) move(chapter, step + 1);
      else if (chapter < LAST) move(chapter + 1, 0);
      else set({ playing: false });
    },
    prev: () => {
      const { chapter, step } = get();
      if (step > 0) move(chapter, step - 1);
      else if (chapter > 0) move(chapter - 1, lastStep(chapter - 1));
    },
    nextChapter: () => { const c = get().chapter; if (c < LAST) move(c + 1, 0); },
    prevChapter: () => { const { chapter, step } = get(); move(step > 0 ? chapter : chapter - 1, 0); },
    replay: () => { set({ nonce: get().nonce + 1 }); move(get().chapter, 0); },
    restart: () => { set({ completed: [], finished: false, nonce: get().nonce + 1 }); move(0, 0, { playing: false }); },
    exit: () => set({ phase: 'opening', playing: false, navOpen: false, help: false, saved: readSaved() }),
    setPlaying: (playing) => set({ playing }),
    toggle: (k) => set({ [k]: !get()[k] } as Partial<ExpState>),
    setWalk: (walk) => {
      set({ walk });
      const s = get();
      if (s.saved) persist({ ...s.saved, walk });
    },
  };
});

export const TOTAL_STEPS = CHAPTERS.reduce((a, c) => a + c.steps.length, 0);
/** 0..1 through the whole experience */
export const overall = (ch: number, step: number) => {
  let n = 0;
  for (let i = 0; i < ch; i++) n += CHAPTERS[i].steps.length;
  return (n + step + 1) / TOTAL_STEPS;
};
