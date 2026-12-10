import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Icon } from '../ui/Icon';
import { Action, BridgeArc, EASE, X, rng } from './kit';
import { CHAPTERS } from './meta';
import { useExp, Walk } from './state';

// Opening screen: a royal-blue field of account markers on two banks of a river,
// a gold bridge drawing itself between them, some markers going orange, then Setu.

const N = 64;
export function Opening() {
  const reduce = useReducedMotion();
  const saved = useExp((s) => s.saved);
  const walk = useExp((s) => s.walk);
  const { begin, resume, setWalk } = useExp.getState();
  const hasSaved = !!saved && (saved.chapter > 0 || saved.step > 0 || saved.completed.length > 0);

  // two banks of markers, deterministic (seed 159)
  const pts = useMemo(() => {
    const r = rng(159);
    return Array.from({ length: N * 2 }, (_, i) => {
      const left = i < N;
      const k = i % N;
      const col = k % 8;
      const row = Math.floor(k / 8);
      const x = (left ? 120 : 1240) + col * 70 + (row % 2) * 35 + (r() - 0.5) * 14;
      const y = 770 + row * 34 + (r() - 0.5) * 8;
      return { x, y, idle: r() < 0.26, delay: 2 + r() * 2.2 };
    });
  }, []);
  const [phase, setPhase] = useState(reduce ? 3 : 0);
  useEffect(() => {
    if (reduce) return;
    const t = [setTimeout(() => setPhase(1), 600), setTimeout(() => setPhase(2), 2200), setTimeout(() => setPhase(3), 3800)];
    return () => t.forEach(clearTimeout);
  }, [reduce]);

  return (
    <div className="absolute inset-0">
      <div className="absolute left-[120px] top-[30px] mono text-[16px] tracking-[0.14em]" style={{ color: X.grey }}>ILLUSTRATIVE SIMULATION · PROPOSED SETU WORKFLOW</div>
      {/* markers */}
      <svg className="absolute inset-0" width="1920" height="1080" aria-hidden>
        <defs>
          <radialGradient id="river" cx="0.5" cy="1" r="0.75"><stop offset="0" stopColor="rgba(47,84,235,0.35)" /><stop offset="1" stopColor="rgba(47,84,235,0)" /></radialGradient>
        </defs>
        <ellipse cx="960" cy="1080" rx="420" ry="300" fill="url(#river)" />
        {pts.map((p, i) => (
          <motion.circle key={i} cx={p.x} cy={p.y} initial={{ r: 0, opacity: 0 }}
            animate={phase >= 1 ? { r: p.idle && phase >= 2 ? 7 : 8, opacity: 1, fill: p.idle && phase >= 2 ? 'rgba(255,138,61,0.1)' : X.teal, stroke: p.idle && phase >= 2 ? X.orange : 'rgba(0,0,0,0)' } : {}}
            strokeWidth={3}
            transition={{ duration: 0.6, delay: phase === 1 ? (i % N) * 0.012 : phase === 2 && p.idle ? p.delay - 2 : 0, ease: EASE }} />
        ))}
        {phase >= 2 && <BridgeArc x1={640} x2={1280} y={840} lift={80} duration={2.2} width={5} pylons />}
      </svg>

      <div className="absolute left-0 right-0 top-[120px] flex flex-col items-center text-center">
        <motion.div className="mono text-[20px] tracking-[0.3em]" style={{ color: X.grey }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}>THE SETU EXPERIENCE</motion.div>
        <motion.div className="flex items-baseline gap-8 mt-5" initial={{ opacity: 0, letterSpacing: '0.5em', filter: 'blur(12px)' }} animate={phase >= 3 ? { opacity: 1, letterSpacing: '0.1em', filter: 'blur(0px)' } : {}} transition={{ duration: 1.4, ease: EASE }}>
          <span className="text-[170px] font-extrabold leading-none" style={{ color: X.gold, textShadow: '0 0 80px rgba(246,185,74,0.35)' }}>SETU</span>
          <span className="deva text-[100px] font-bold leading-none" style={{ color: X.goldSoft }}>सेतु</span>
        </motion.div>
        <motion.div className="text-[40px] font-semibold mt-6 max-w-[1300px]" initial={{ opacity: 0, y: 14 }} animate={phase >= 3 ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.9, delay: 0.5, ease: EASE }}>
          From account inactivity to meaningful financial inclusion.
        </motion.div>
        <motion.div className="mono text-[19px] tracking-[0.2em] mt-4" style={{ color: X.grey }} initial={{ opacity: 0 }} animate={phase >= 3 ? { opacity: 1 } : {}} transition={{ duration: 0.9, delay: 0.8 }}>
          INTERACTIVE SYSTEM DEMONSTRATION · TEAM 159 SOULS
        </motion.div>

        <motion.div className="flex items-center gap-4 mt-12" initial={{ opacity: 0, y: 16 }} animate={phase >= 3 ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, delay: 1.1, ease: EASE }}>
          {hasSaved ? (
            <>
              <Action icon="play" onClick={resume}>Resume · {CHAPTERS[saved!.chapter].num} {CHAPTERS[saved!.chapter].nav}</Action>
              <Action tone="ghost" icon="rewind" onClick={begin}>Start from beginning</Action>
            </>
          ) : (
            <>
              <Action icon="play" onClick={begin}>Begin experience</Action>
              <Action tone="ghost" icon="play" onClick={resume} disabled>Resume</Action>
            </>
          )}
        </motion.div>
        <motion.div className="flex items-center gap-3 mt-7" initial={{ opacity: 0 }} animate={phase >= 3 ? { opacity: 1 } : {}} transition={{ delay: 1.4 }}>
          <span className="mono text-[15px] tracking-[0.14em] uppercase" style={{ color: X.grey }}>Walkthrough</span>
          <div className="flex rounded-full p-1" style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid ${X.line}` }} role="radiogroup" aria-label="Walkthrough mode">
            {([['presenter', 'Presenter-controlled'], ['guided', 'Self-guided']] as [Walk, string][]).map(([w, l]) => (
              <button key={w} role="radio" aria-checked={walk === w} onClick={() => setWalk(w)} className="rounded-full px-4 py-1.5 text-[17px] font-semibold transition-colors" style={{ background: walk === w ? X.royal : 'transparent', color: walk === w ? '#fff' : X.grey }}>{l}</button>
            ))}
          </div>
          <span className="text-[16px] ml-2 flex items-center gap-2" style={{ color: X.dim }}><Icon name="chapters" size={16} /> Press ? for keyboard shortcuts</span>
        </motion.div>
      </div>
    </div>
  );
}
