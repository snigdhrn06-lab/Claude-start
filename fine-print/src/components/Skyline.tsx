import { useMemo } from 'react';
import s from './Skyline.module.css';

/** Bengaluru at night through the office window. Window lights twinkle slowly (idle life); still in reduced motion. */
export function Skyline({ height = 220, seed = 7 }: { height?: number; seed?: number }) {
  const towers = useMemo(() => {
    let x = 0, r = seed;
    const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    const out: { x: number; w: number; h: number; lights: { x: number; y: number; d: number }[] }[] = [];
    while (x < 1200) {
      const w = 40 + rnd() * 70;
      // Keep the moon clear: towers under it stay below its lower edge.
      const underMoon = x < 1010 && x + w > 950;
      const h = underMoon ? 50 + rnd() * 90 : 60 + rnd() * 150;
      const lights = [];
      for (let ly = 12; ly < h - 8; ly += 14) for (let lx = 8; lx < w - 8; lx += 12) if (rnd() > 0.62) lights.push({ x: x + lx, y: 240 - h + ly, d: rnd() * 8 });
      out.push({ x, w, h, lights });
      x += w + 6 + rnd() * 14;
    }
    return out;
  }, [seed]);
  return (
    <svg className={s.sky} viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice" style={{ height }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sky-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky-top)" /><stop offset="1" stopColor="var(--sky-bottom)" /></linearGradient>
      </defs>
      <rect width="1200" height="240" fill="url(#sky-g)" />
      <circle cx="980" cy="52" r="22" fill="var(--moon)" opacity="0.85" />
      {towers.map((t, i) => (
        <g key={i}>
          <rect x={t.x} y={240 - t.h} width={t.w} height={t.h} fill={i % 3 ? 'var(--tower-a)' : 'var(--tower-b)'} />
          {t.lights.map((l, j) => <rect key={j} className={s.light} x={l.x} y={l.y} width="5" height="6" rx="1" style={{ animationDelay: `${l.d}s` }} />)}
        </g>
      ))}
    </svg>
  );
}
