import type { Profile } from './profile';

/** Chapter gating. Chapter 1 (the full year) and the tutorial are always open; educator mode opens all. */
export function chapterUnlocked(n: number, p: Pick<Profile, 'chapters' | 'tutorialDone' | 'educator'>): boolean {
  if (p.educator || n <= 1) return true;
  if (n === 2) return p.tutorialDone || !!p.chapters[0];
  return (p.chapters[n - 1]?.stars ?? 0) >= 1;
}
export function unlockHint(n: number): string {
  if (n === 2) return 'Finish the 3-minute tutorial to open this.';
  return `Earn a star in Chapter ${n - 1} to open this.`;
}
