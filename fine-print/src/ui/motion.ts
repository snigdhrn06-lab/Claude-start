import { useEffect, useState } from 'react';

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_INOUT = [0.65, 0, 0.35, 1] as const;
export const DUR = { micro: 0.12, small: 0.22, medium: 0.42, large: 0.7 };

export function usePrefersReducedMotion(): boolean {
  const q = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(q).matches);
  useEffect(() => {
    const m = window.matchMedia?.(q);
    if (!m) return;
    const on = () => setReduced(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return !!reduced;
}

/** Counts from 0 to `to` over `ms` (ease-out); returns the final value immediately when reduced motion is on. */
export function useCountUp(to: number, ms = 700, start = true, reduced = false): number {
  const [v, setV] = useState(reduced || !start ? to : 0);
  useEffect(() => {
    if (reduced || !start) { setV(to); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      setV(to * e);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, start, reduced]);
  return v;
}
