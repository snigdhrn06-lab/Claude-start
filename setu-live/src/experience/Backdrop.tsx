import { useEffect } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { X } from './kit';

// The royal-blue environment behind every chapter: two slow glows with mouse parallax,
// a faint survey grid, and the gold bridge along the bottom that grows with overall progress.
export function Backdrop({ progress, chapter }: { progress: number; chapter: number }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 40, damping: 20 });
  const sy = useSpring(my, { stiffness: 40, damping: 20 });
  const fx = useTransform(sx, (v) => v * -18);
  const fy = useTransform(sy, (v) => v * -12);
  const bx = useTransform(sx, (v) => v * 30);
  const by = useTransform(sy, (v) => v * 20);
  useEffect(() => {
    if (reduce) return;
    const m = (e: MouseEvent) => { mx.set(e.clientX / window.innerWidth - 0.5); my.set(e.clientY / window.innerHeight - 0.5); };
    window.addEventListener('mousemove', m);
    return () => window.removeEventListener('mousemove', m);
  }, [reduce, mx, my]);

  // the glows drift a little with each chapter, so moving through the story feels like moving through space
  const gx = 30 + ((chapter * 37) % 50);
  const d = 'M -40 1040 Q 960 840 1960 1040';
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${X.navy} 0%, #071131 60%, ${X.navy} 100%)` }} />
      <motion.div className="absolute -inset-20" style={{ x: bx, y: by }}>
        <motion.div className="absolute rounded-full" style={{ width: 1300, height: 900, background: 'radial-gradient(closest-side, rgba(47,84,235,0.32), rgba(47,84,235,0))' }} animate={{ left: `${gx}%`, top: '-20%' }} transition={{ duration: 2.4, ease: [0.22, 0.8, 0.24, 1] }} />
        <motion.div className="absolute rounded-full" style={{ width: 900, height: 700, background: 'radial-gradient(closest-side, rgba(108,139,255,0.16), rgba(108,139,255,0))' }} animate={{ left: `${70 - gx / 2}%`, top: '45%' }} transition={{ duration: 2.4, ease: [0.22, 0.8, 0.24, 1] }} />
      </motion.div>
      <motion.svg className="absolute -inset-10" width="2000" height="1160" style={{ x: fx, y: fy }}>
        <defs>
          <pattern id="survey" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke="rgba(140,165,255,0.055)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="2000" height="1160" fill="url(#survey)" />
      </motion.svg>
      <svg className="absolute inset-0" width="1920" height="1080">
        <path d={d} fill="none" stroke="rgba(246,185,74,0.12)" strokeWidth="2" />
        <motion.path d={d} fill="none" stroke={X.gold} strokeWidth="3" strokeLinecap="round" initial={false} animate={{ pathLength: progress }} transition={{ duration: 1.2, ease: [0.22, 0.8, 0.24, 1] }} style={{ filter: 'drop-shadow(0 0 6px rgba(246,185,74,0.6))' }} opacity={0.55} />
      </svg>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(1400px 900px at 50% 45%, transparent 55%, rgba(2,5,14,0.65) 100%)' }} />
    </div>
  );
}
