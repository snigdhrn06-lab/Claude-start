// About two dozen achievements. Every one is earned by play; none can be bought.
import type { ProgressEvent } from '../engine';

export interface AchievementCtx {
  events: ProgressEvent[];
  stars: number; chapter: number | null; daily: boolean; value: number; deltaVsStart: number;
  predictionsRight: number; confessions: number; whispers: number; codexCount: number; level: number;
  streak: number; chaptersStars: Record<string, number>; dailyCount: number; plays: number; usedUndo: boolean; pro: boolean;
}
export interface Achievement { id: string; name: string; text: string; xp: number; test: (c: AchievementCtx) => boolean }

const has = (c: AchievementCtx, t: ProgressEvent['type']) => c.events.some((e) => e.type === t);

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_day', name: 'First day', text: 'Finish the tutorial.', xp: 50, test: (c) => c.chapter === 0 },
  { id: 'first_star', name: 'Gold star', text: 'Earn your first star.', xp: 20, test: (c) => c.stars >= 1 },
  { id: 'three_stars', name: 'Fine print reader', text: 'Earn three stars on any chapter.', xp: 60, test: (c) => c.stars === 3 && c.chapter !== null },
  { id: 'ghostbuster', name: 'Ghostbuster', text: 'Spot ghost accounts in your own run.', xp: 30, test: (c) => c.events.some((e) => e.type === 'gaming_spotted' && e.flag === 'ghost_accounts') },
  { id: 'paper_planes', name: 'Paper planes', text: 'See mis-selling happen.', xp: 30, test: (c) => c.events.some((e) => e.type === 'gaming_spotted' && e.flag === 'mis_selling') },
  { id: 'clean', name: 'Clean books', text: 'Play a quarter with no gaming at all.', xp: 80, test: (c) => has(c, 'no_gaming') },
  { id: 'everyone_up', name: 'Everybody wins', text: 'Every RM earns the bank real profit in one quarter.', xp: 80, test: (c) => has(c, 'everyone_positive') },
  { id: 'in_black', name: 'In the black', text: 'Finish a quarter with positive real profit.', xp: 40, test: (c) => has(c, 'positive_quarter') },
  { id: 'big_turn', name: 'Turnaround', text: 'Beat the plan you were handed by ₹10L or more.', xp: 80, test: (c) => c.deltaVsStart >= 10 },
  { id: 'oracle', name: 'Oracle', text: 'Get all three predictions right.', xp: 50, test: (c) => c.predictionsRight === 3 },
  { id: 'confession', name: 'Confession', text: 'Get an RM to admit something with evidence.', xp: 40, test: (c) => c.confessions > 0 },
  { id: 'whisper', name: 'Water cooler', text: 'Use the whisper network.', xp: 10, test: (c) => c.whispers > 0 },
  { id: 'walkout', name: 'Exit interview', text: 'Lose an RM to a better offer.', xp: 20, test: (c) => has(c, 'resignation') },
  { id: 'regulator', name: 'Please hold for the regulator', text: 'Get fined by the regulator.', xp: 20, test: (c) => has(c, 'regulator') },
  { id: 'cap', name: 'Glass ceiling', text: 'Watch RMs hit the cap.', xp: 10, test: (c) => has(c, 'cap_hit') },
  { id: 'codex5', name: 'Note taker', text: 'Unlock 5 Codex cards.', xp: 40, test: (c) => c.codexCount >= 5 },
  { id: 'codex12', name: 'Case writer', text: 'Unlock 12 Codex cards.', xp: 80, test: (c) => c.codexCount >= 12 },
  { id: 'codex18', name: 'Incentive scholar', text: 'Unlock all 18 Codex cards.', xp: 200, test: (c) => c.codexCount >= 18 },
  { id: 'daily1', name: 'Morning shift', text: 'Play your first Daily Desk.', xp: 20, test: (c) => c.daily },
  { id: 'daily7', name: 'Regular', text: 'Play 7 Daily Desks.', xp: 80, test: (c) => c.dailyCount >= 7 },
  { id: 'streak3', name: 'Three in a row', text: 'Reach a 3-day streak.', xp: 30, test: (c) => c.streak >= 3 },
  { id: 'streak7', name: 'A full week', text: 'Reach a 7-day streak.', xp: 80, test: (c) => c.streak >= 7 },
  { id: 'all_chapters', name: 'Season pass', text: 'Earn a star on every chapter.', xp: 150, test: (c) => [0, 1, 2, 3, 4].every((n) => (c.chaptersStars[n] ?? 0) >= 1) },
  { id: 'pro', name: 'Pro mode', text: 'Sign a plan in pro mode.', xp: 10, test: (c) => c.pro },
  { id: 'undo', name: 'Second thoughts', text: 'Undo a change before signing.', xp: 5, test: (c) => c.usedUndo },
  { id: 'level5', name: 'Team Lead', text: 'Reach level 6.', xp: 0, test: (c) => c.level >= 6 },
];
