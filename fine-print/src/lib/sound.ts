// Procedural sounds (ZzFX): no audio files, ~1 KB. Off by default; every sound has a visual twin.
import { zzfx } from 'zzfx';
import { useSettings } from './settings';

// [volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush, delay, sustainVolume, decay, tremolo]
const SOUNDS = {
  tap: [0.25, 0, 900, 0, 0.01, 0.03, 1, 1.5],
  toggle: [0.3, 0, 620, 0, 0.01, 0.05, 0, 1.2, 0, 0, 200, 0.02],
  drop: [0.4, 0, 180, 0, 0.02, 0.09, 1, 2, -4],
  coin: [0.35, 0, 1400, 0, 0.02, 0.18, 1, 0.6, 0, 0, 500, 0.04],
  ghost: [0.25, 0.1, 380, 0.03, 0.08, 0.22, 0, 1, -3, 0, 0, 0, 0, 0, 6],
  whoosh: [0.25, 0.2, 240, 0.02, 0.04, 0.16, 4, 0, 6, 0, 0, 0, 0, 1.4],
  stamp: [0.6, 0, 70, 0, 0.02, 0.2, 4, 3, -2, 0, 0, 0, 0, 0.8],
  star: [0.4, 0, 1046, 0.01, 0.08, 0.35, 0, 1.4, 0, 0, 523, 0.07],
  levelUp: [0.45, 0, 523, 0.02, 0.18, 0.4, 0, 1.2, 0, 0, 262, 0.09, 0.09],
  error: [0.3, 0, 180, 0, 0.05, 0.12, 2, 1.2],
} as const;
export type SoundName = keyof typeof SOUNDS;

let last: Partial<Record<SoundName, number>> = {};
export function play(name: SoundName) {
  const s = useSettings.getState();
  if (!s.sound || typeof window === 'undefined') return;
  const now = performance.now();
  if ((last[name] ?? 0) > now - 60) return; // throttle rapid repeats
  last = { ...last, [name]: now };
  try {
    const p = [...SOUNDS[name]] as number[];
    p[0] = p[0] * s.volume * 2;
    zzfx(...p);
  } catch { /* audio blocked until first gesture */ }
}

export function useSound() { return play; }
