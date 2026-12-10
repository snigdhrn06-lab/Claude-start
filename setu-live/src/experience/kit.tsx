import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useReducedMotion } from 'framer-motion';
import { Icon } from '../ui/Icon';
import { IconName } from '../ui/iconPaths';
import { CHAPTERS } from './meta';
import { useExp } from './state';

// Shared visual language for The Setu Experience.
// Everything inside the stage is laid out on a 1920 × 1080 canvas and scaled to fit.

export const X = {
  navy: '#050A1C',
  navy2: '#0A1430',
  royal: '#2F54EB',
  royalSoft: '#6C8BFF',
  gold: '#F6B94A',
  goldSoft: '#FFE0A0',
  saffron: '#FF9F43',
  teal: '#35D0BA',
  orange: '#FF8A3D',
  paper: '#F4EFE6',
  grey: '#A3ABC0',
  dim: '#5D6680',
  line: 'rgba(255,255,255,0.12)',
};
export const EASE = [0.22, 0.8, 0.24, 1] as const;
export const W = 1920;
export const H = 1080;

/** Scales a fixed 16:9 canvas to the viewport, letterboxed. */
export function Stage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current?.parentElement;
    if (!el) return;
    const fit = () => setK(Math.min(el.clientWidth / W, el.clientHeight / H));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="absolute left-1/2 top-1/2" style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${k})`, transformOrigin: '50% 50%' }}>
      {children}
    </div>
  );
}

/** A number that counts up when it appears. */
export function Count({ to, decimals = 0, prefix = '', suffix = '', duration = 1.4, className = '', start = true }: { to: number; decimals?: number; prefix?: string; suffix?: string; duration?: number; className?: string; start?: boolean }) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce || !start ? (start ? to : 0) : 0);
  useEffect(() => {
    if (!start) { setV(0); return; }
    if (reduce) { setV(to); return; }
    const c = animate(0, to, { duration, ease: EASE, onUpdate: setV });
    return () => c.stop();
  }, [to, start, reduce, duration]);
  return <span className={className}>{prefix}{v.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</span>;
}

/** Fades content in when `on`, keeps its space otherwise. */
export function Reveal({ on, children, delay = 0, y = 18, className = '', style }: { on: boolean; children: ReactNode; delay?: number; y?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <motion.div className={className} style={style} initial={false} animate={on ? { opacity: 1, y: 0, filter: 'blur(0px)' } : { opacity: 0, y, filter: 'blur(6px)' }} transition={{ duration: 0.7, delay: on ? delay : 0, ease: EASE }} aria-hidden={!on}>
      {children}
    </motion.div>
  );
}

export function Tag({ children, tone = 'mute', className = '' }: { children: ReactNode; tone?: 'mute' | 'gold' | 'teal' | 'orange' | 'royal'; className?: string }) {
  const c = { mute: X.grey, gold: X.gold, teal: X.teal, orange: X.orange, royal: X.royalSoft }[tone];
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 mono text-[16px] tracking-[0.08em] uppercase whitespace-nowrap ${className}`} style={{ color: c, border: `1px solid ${c}55`, background: `${c}14` }}>
      {children}
    </span>
  );
}

/** Every fix shows the rail it runs on. */
export function Rail({ name }: { name: string }) {
  const none = name === 'None';
  return (
    <span className="inline-flex items-center gap-2 rounded-md px-2.5 py-1 mono text-[15px] font-semibold tracking-wide whitespace-nowrap" style={{ color: none ? X.grey : X.goldSoft, background: none ? 'rgba(255,255,255,0.05)' : 'rgba(246,185,74,0.12)', border: `1px solid ${none ? 'rgba(255,255,255,0.14)' : 'rgba(246,185,74,0.45)'}` }}>
      <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden><path d="M1 9 Q8 -2 15 9" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
      RAIL · {name}
    </span>
  );
}

export function Illustrative({ text = 'ILLUSTRATIVE · a composite person, not a real case' }: { text?: string }) {
  return <Tag tone="royal">{text}</Tag>;
}

/** The header every chapter shares: number, title, headline, intro. */
export function ChapterHead({ ch, compact = false }: { ch: number; compact?: boolean }) {
  const m = CHAPTERS[ch];
  const navOpen = useExp((s) => s.navOpen);
  const toggle = useExp((s) => s.toggle);
  return (
    <header className="absolute left-[120px] top-[64px] right-[140px]">
      <div className="flex items-center gap-4">
        <span className="mono text-[22px] font-bold" style={{ color: X.gold }}>{m.num}</span>
        <span className="h-px w-10" style={{ background: X.gold }} />
        <span className="mono text-[18px] tracking-[0.18em] uppercase" style={{ color: X.grey }}>{m.title}</span>
        <button onClick={() => toggle('navOpen')} className="ml-2 mono text-[15px] tracking-[0.12em] uppercase rounded-full px-3 py-1 border hover:bg-white/5 transition-colors" style={{ color: X.grey, borderColor: X.line }} aria-expanded={navOpen} title="Open the chapter navigator (N)">
          All chapters
        </button>
      </div>
      <motion.h1 key={m.headline} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }} className={`${compact ? 'text-[52px]' : 'text-[60px]'} font-extrabold tracking-tight leading-[1.05] mt-4 text-paper`}>
        {m.headline}
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.25 }} className="text-[25px] mt-3 max-w-[1200px] leading-snug" style={{ color: X.grey }}>
        {m.intro}
      </motion.p>
    </header>
  );
}

/** Right-hand panel that explains a selected element. */
export function Detail({ id, title, tone = 'gold', icon, children, onClose, className = '' }: { id: string | number | null; title: ReactNode; tone?: 'gold' | 'teal' | 'orange' | 'royal'; icon?: IconName; children: ReactNode; onClose?: () => void; className?: string }) {
  const c = { gold: X.gold, teal: X.teal, orange: X.orange, royal: X.royalSoft }[tone];
  return (
    <AnimatePresence mode="wait">
      {id !== null && (
        <motion.aside key={String(id)} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.45, ease: EASE }} className={`rounded-[22px] p-7 ${className}`} style={{ background: 'linear-gradient(180deg, rgba(16,28,66,0.92), rgba(8,15,38,0.94))', border: `1px solid ${c}44`, boxShadow: `0 30px 80px -30px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.06)` }} role="region" aria-live="polite" aria-label="Details">
          <div className="flex items-start gap-3">
            {icon && <span className="mt-1" style={{ color: c }}><Icon name={icon} size={30} /></span>}
            <div className="text-[30px] font-bold leading-tight flex-1">{title}</div>
            {onClose && (
              <button onClick={onClose} aria-label="Close details" className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10" style={{ color: X.grey }}><Icon name="cross" size={18} /></button>
            )}
          </div>
          <div className="mt-4 text-[22px] leading-snug" style={{ color: '#D9DCE6' }}>{children}</div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

/** A labelled row inside a Detail panel. */
export function Field({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <div className="mono text-[15px] tracking-[0.12em] uppercase" style={{ color: X.grey }}>{k}</div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

/** A primary call to action inside the stage. */
export function Action({ children, onClick, tone = 'gold', icon, disabled }: { children: ReactNode; onClick: () => void; tone?: 'gold' | 'ghost'; icon?: IconName; disabled?: boolean }) {
  const gold = tone === 'gold';
  return (
    <button onClick={onClick} disabled={disabled} className="inline-flex items-center gap-3 rounded-full px-7 py-3.5 mono text-[19px] font-bold tracking-[0.14em] uppercase transition-[transform,background,opacity] duration-200 hover:-translate-y-0.5 disabled:opacity-40 disabled:hover:translate-y-0" style={gold ? { background: X.gold, color: '#1A1205', boxShadow: '0 12px 40px -12px rgba(246,185,74,0.7)' } : { border: `1px solid ${X.line}`, color: X.paper, background: 'rgba(255,255,255,0.04)' }}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  );
}

/** The gold bridge: an arc that draws itself. */
export function BridgeArc({ x1, x2, y, lift, progress = 1, width = 4, glow = true, delay = 0, duration = 1.6, pylons = false }: { x1: number; x2: number; y: number; lift: number; progress?: number; width?: number; glow?: boolean; delay?: number; duration?: number; pylons?: boolean }) {
  const d = `M ${x1} ${y} Q ${(x1 + x2) / 2} ${y - lift * 2} ${x2} ${y}`;
  return (
    <g>
      {glow && <motion.path d={d} fill="none" stroke={X.gold} strokeWidth={width * 4} strokeLinecap="round" opacity={0.16} style={{ filter: 'blur(8px)' }} initial={{ pathLength: 0 }} animate={{ pathLength: progress }} transition={{ duration, delay, ease: EASE }} />}
      <motion.path d={d} fill="none" stroke={X.gold} strokeWidth={width} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: progress }} transition={{ duration, delay, ease: EASE }} />
      {pylons && [x1, x2].map((x) => (
        <motion.rect key={x} x={x - width} y={y} width={width * 2} height={lift * 0.5} fill={X.gold} opacity={0.5} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} style={{ transformOrigin: `${x}px ${y}px` }} transition={{ duration: 0.6, delay }} />
      ))}
    </g>
  );
}

/** Small legend chip with the marker shape: colour is never the only cue. */
export function Marker({ kind, size = 18 }: { kind: 'use' | 'idle' | 'sunita' | 'neutral'; size?: number }) {
  const r = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      {kind === 'use' && <circle cx={r} cy={r} r={r - 1} fill={X.teal} />}
      {kind === 'idle' && <circle cx={r} cy={r} r={r - 2.5} fill="none" stroke={X.orange} strokeWidth={3} />}
      {kind === 'neutral' && <circle cx={r} cy={r} r={r - 1} fill={X.dim} />}
      {kind === 'sunita' && <circle cx={r} cy={r} r={r - 2.5} fill="none" stroke={X.gold} strokeWidth={3} />}
    </svg>
  );
}

/** Seeded PRNG so every marker layout is the same on every run (seed 159). */
export function rng(seed = 159) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The 100-marker field used in 00, the opening and the finale: which cells are unused, and which one is Sunita. */
export const FIELD = (() => {
  const r = rng(159);
  const idx = Array.from({ length: 100 }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const idle = new Set(idx.slice(0, 26));
  const sunita = idx[7];
  return { idle, sunita };
})();
