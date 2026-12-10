// Local-first player profile (guest). Phase C/E extend this; the shape is versioned.
import { create } from 'zustand';

export interface Profile {
  version: 1;
  displayName: string;
  avatarStyle: number;
  xp: number;
  streak: number;
  bestStreak: number;
  lastActiveDay: string | null; // YYYY-MM-DD (IST)
  freezes: number;
  insight: number;
}
const KEY = 'fp-profile-v1';
const DEFAULT: Profile = { version: 1, displayName: 'Guest', avatarStyle: 0, xp: 0, streak: 0, bestStreak: 0, lastActiveDay: null, freezes: 0, insight: 0 };

function load(): Profile {
  try { const p = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return p && p.version === 1 ? { ...DEFAULT, ...p } : DEFAULT; } catch { return DEFAULT; }
}

interface ProfileState extends Profile { addXp: (n: number) => void; patch: (p: Partial<Profile>) => void; reset: () => void }
export const useProfile = create<ProfileState>()((set) => ({
  ...load(),
  addXp: (n) => set((s) => ({ xp: s.xp + Math.max(0, Math.round(n)) })),
  patch: (p) => set(p),
  reset: () => set(DEFAULT),
}));
if (typeof window !== 'undefined') {
  useProfile.subscribe((s) => {
    const { addXp: _a, patch: _p, reset: _r, ...data } = s;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
  });
}
