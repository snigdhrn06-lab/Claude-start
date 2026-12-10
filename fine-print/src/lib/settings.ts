// Player settings: local-first, applied to <html> as data attributes.
import { create } from 'zustand';

export type Theme = 'dark' | 'light' | 'system';
export type MotionPref = 'full' | 'reduced' | 'system';
export interface Settings { sound: boolean; volume: number; haptics: boolean; motion: MotionPref; theme: Theme }

const KEY = 'fp-settings-v1';
const DEFAULTS: Settings = { sound: false, volume: 0.3, haptics: true, motion: 'system', theme: 'dark' };

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const s = JSON.parse(raw);
    return {
      sound: !!s.sound, volume: Math.min(1, Math.max(0, Number(s.volume ?? 0.3))), haptics: s.haptics !== false,
      motion: ['full', 'reduced', 'system'].includes(s.motion) ? s.motion : 'system',
      theme: ['dark', 'light', 'system'].includes(s.theme) ? s.theme : 'dark',
    };
  } catch { return DEFAULTS; }
}

interface SettingsState extends Settings { set: (p: Partial<Settings>) => void }

export const useSettings = create<SettingsState>()((set) => ({
  ...load(),
  set: (p) => set(p),
}));

const mq = (q: string) => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q) : null);

export function resolvedTheme(t: Theme): 'dark' | 'light' {
  if (t !== 'system') return t;
  return mq('(prefers-color-scheme: light)')?.matches ? 'light' : 'dark';
}
export function reducedMotion(m: MotionPref = useSettings.getState().motion): boolean {
  if (m === 'reduced') return true;
  if (m === 'full') return false;
  return !!mq('(prefers-reduced-motion: reduce)')?.matches;
}

function apply(s: Settings) {
  const root = document.documentElement;
  root.dataset.theme = resolvedTheme(s.theme);
  root.dataset.motion = reducedMotion(s.motion) ? 'reduced' : 'full';
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', root.dataset.theme === 'light' ? '#FBF7EF' : '#0B0D14');
}

if (typeof window !== 'undefined') {
  apply(useSettings.getState());
  useSettings.subscribe((s) => {
    apply(s);
    try { localStorage.setItem(KEY, JSON.stringify({ sound: s.sound, volume: s.volume, haptics: s.haptics, motion: s.motion, theme: s.theme })); } catch { /* private mode */ }
  });
  mq('(prefers-color-scheme: light)')?.addEventListener('change', () => apply(useSettings.getState()));
  mq('(prefers-reduced-motion: reduce)')?.addEventListener('change', () => apply(useSettings.getState()));
}

/** React hook: true when motion should be reduced (system or in-app setting). */
export function useReducedMotion(): boolean {
  const m = useSettings((s) => s.motion);
  return reducedMotion(m);
}
