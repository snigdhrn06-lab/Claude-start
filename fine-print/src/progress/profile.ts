// Local-first player profile (guest). Versioned; v1 profiles migrate. Synced to the backend when signed in.
import { create } from 'zustand';
import { istDate, type ProgressEvent } from '../engine';
import { levelFromXp } from './levels';
import { ACHIEVEMENTS, type AchievementCtx } from './achievements';
import { codexFromEvents, CODEX_IDS } from './codex';

export interface DailyRecord { value: number; stars: number; grid: string; modifiers: string[] }
export interface Profile {
  version: 2;
  displayName: string;
  avatarStyle: number;
  xp: number;
  streak: number;
  bestStreak: number;
  lastActiveDay: string | null; // YYYY-MM-DD (IST)
  freezes: number; // max 2, earned every 7 days of streak; never sold
  insight: number; // max 10, earned by stars; spent on whispers
  chapters: Record<string, { stars: number; best: number }>;
  codex: string[];
  achievements: string[];
  daily: Record<string, DailyRecord>;
  plays: number;
  tutorialDone: boolean;
  seenCodexIntro: boolean;
  /** Educator mode opens every chapter (for classrooms). */
  educator: boolean;
}
const KEY = 'fp-profile-v1';
export const DEFAULT_PROFILE: Profile = {
  version: 2, displayName: 'Guest', avatarStyle: 0, xp: 0, streak: 0, bestStreak: 0, lastActiveDay: null, freezes: 0, insight: 3,
  chapters: {}, codex: [], achievements: [], daily: {}, plays: 0, tutorialDone: false, seenCodexIntro: false, educator: false,
};
export const MAX_INSIGHT = 10;
export const MAX_FREEZES = 2;

function load(): Profile {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!p) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...p, version: 2 };
  } catch { return DEFAULT_PROFILE; }
}

const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** Streak after activity today. Missing days eat earned freezes first; no purchases, no guilt. */
export function nextStreak(p: Pick<Profile, 'streak' | 'lastActiveDay' | 'freezes' | 'bestStreak'>, today: string) {
  if (p.lastActiveDay === today) return { streak: p.streak, freezes: p.freezes, usedFreeze: 0, bestStreak: p.bestStreak };
  let streak = p.streak, freezes = p.freezes, usedFreeze = 0;
  if (!p.lastActiveDay) streak = 1;
  else {
    const gap = dayDiff(p.lastActiveDay, today) - 1; // missed days
    if (gap <= 0) streak += 1;
    else if (gap <= freezes) { freezes -= gap; usedFreeze = gap; streak += 1; }
    else streak = 1;
  }
  if (streak > 0 && streak % 7 === 0) freezes = Math.min(MAX_FREEZES, freezes + 1);
  return { streak, freezes, usedFreeze, bestStreak: Math.max(p.bestStreak, streak) };
}

export interface PlayInput {
  events: ProgressEvent[]; stars: number; chapter: number | null; dailyDate?: string; dailyRecord?: DailyRecord;
  value: number; deltaVsStart: number; predictionsRight: number; confessions: number; whispers: number; usedUndo: boolean; pro: boolean;
}
export interface Rewards { xp: number; levelBefore: number; levelAfter: number; title: string; achievements: string[]; codex: string[]; insight: number; streak: number; usedFreeze: number; newBest: boolean }

interface ProfileState extends Profile {
  addXp: (n: number) => void;
  patch: (p: Partial<Profile>) => void;
  reset: () => void;
  spendInsight: () => boolean;
  recordPlay: (i: PlayInput) => Rewards;
  replace: (p: Profile) => void;
}

export const useProfile = create<ProfileState>()((set, get) => ({
  ...load(),
  addXp: (n) => set((s) => ({ xp: s.xp + Math.max(0, Math.round(n)) })),
  patch: (p) => set(p),
  reset: () => set(DEFAULT_PROFILE),
  replace: (p) => set({ ...DEFAULT_PROFILE, ...p, version: 2 }),
  spendInsight: () => { const s = get(); if (s.insight <= 0) return false; set({ insight: s.insight - 1 }); return true; },
  recordPlay: (i) => {
    const s = get();
    const today = istDate();
    const st = nextStreak(s, today);
    const levelBefore = levelFromXp(s.xp).level;
    const newCodex = codexFromEvents(i.events).filter((id) => !s.codex.includes(id));
    const codex = [...s.codex, ...newCodex];
    const chapters = { ...s.chapters };
    let newBest = false;
    if (i.chapter !== null) {
      const prev = chapters[i.chapter];
      newBest = !prev || i.value > prev.best;
      chapters[i.chapter] = { stars: Math.max(prev?.stars ?? 0, i.stars), best: Math.max(prev?.best ?? -Infinity, i.value) };
    }
    const daily = i.dailyDate && i.dailyRecord && !s.daily[i.dailyDate] ? { ...s.daily, [i.dailyDate]: i.dailyRecord } : s.daily;
    let xp = 50 + 30 * i.stars + 20 * newCodex.length + (i.dailyDate ? 40 : 0) + (i.chapter === 0 && !s.tutorialDone ? 50 : 0);
    const ctx = (lvl: number): AchievementCtx => ({
      events: i.events, stars: i.stars, chapter: i.chapter, daily: !!i.dailyDate, value: i.value, deltaVsStart: i.deltaVsStart,
      predictionsRight: i.predictionsRight, confessions: i.confessions, whispers: i.whispers, codexCount: codex.length, level: lvl,
      streak: st.streak, chaptersStars: Object.fromEntries(Object.entries(chapters).map(([k, v]) => [k, v.stars])), dailyCount: Object.keys(daily).length,
      plays: s.plays + 1, usedUndo: i.usedUndo, pro: i.pro,
    });
    const got = ACHIEVEMENTS.filter((a) => !s.achievements.includes(a.id) && a.test(ctx(levelFromXp(s.xp + xp).level)));
    xp += got.reduce((a, b) => a + b.xp, 0);
    const after = levelFromXp(s.xp + xp);
    const insightGain = Math.min(MAX_INSIGHT - s.insight, i.stars === 3 ? 2 : i.stars >= 1 ? 1 : 0);
    set({
      xp: s.xp + xp, codex, chapters, daily, achievements: [...s.achievements, ...got.map((a) => a.id)], plays: s.plays + 1,
      insight: s.insight + Math.max(0, insightGain), streak: st.streak, freezes: st.freezes, bestStreak: st.bestStreak, lastActiveDay: today,
      tutorialDone: s.tutorialDone || i.chapter === 0,
    });
    return { xp, levelBefore, levelAfter: after.level, title: after.title, achievements: got.map((a) => a.id), codex: newCodex, insight: Math.max(0, insightGain), streak: st.streak, usedFreeze: st.usedFreeze, newBest };
  },
}));

export const codexTotal = CODEX_IDS.length;

if (typeof window !== 'undefined') {
  useProfile.subscribe((s) => {
    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(s)) if (typeof v !== 'function') data[k] = v;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
  });
}
