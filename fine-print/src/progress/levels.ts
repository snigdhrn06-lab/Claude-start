// XP curve: XP needed to go from level n to n+1 = 100·n^1.5, rounded to 10.
export const xpForLevel = (n: number) => Math.round((100 * Math.pow(n, 1.5)) / 10) * 10;
export const TITLES = ['Trainee', 'Team Lead', 'Branch Manager', 'Regional Head', 'Zonal Head', 'Head of Sales', 'CHRO', 'Incentive Architect'];
export const titleFor = (level: number) => TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 5))];

/** Level and progress from total XP. */
export function levelFromXp(xp: number): { level: number; into: number; need: number; title: string } {
  let level = 1, left = Math.max(0, xp);
  while (left >= xpForLevel(level)) { left -= xpForLevel(level); level++; }
  return { level, into: left, need: xpForLevel(level), title: titleFor(level) };
}
