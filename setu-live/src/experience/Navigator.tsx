import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Icon } from '../ui/Icon';
import { EASE, X } from './kit';
import { CHAPTERS } from './meta';
import { useExp } from './state';

/** The current-chapter dot: yellow, pulsing 1 → 1.35 on a 1.6 s loop, with a glow ring. */
export function CurrentDot({ size = 14 }: { size?: number }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size * 2, height: size * 2 }}>
      {!reduce && <motion.span className="absolute rounded-full" style={{ width: size * 2, height: size * 2, border: `2px solid ${X.gold}` }} animate={{ scale: [0.7, 1.25], opacity: [0.7, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }} />}
      <motion.span className="rounded-full" style={{ width: size, height: size, background: X.gold, boxShadow: `0 0 14px 4px rgba(246,185,74,0.55)` }} animate={reduce ? {} : { scale: [1, 1.35, 1] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />
    </span>
  );
}

export function Navigator({ visible }: { visible: boolean }) {
  const chapter = useExp((s) => s.chapter);
  const step = useExp((s) => s.step);
  const completed = useExp((s) => s.completed);
  const open = useExp((s) => s.navOpen);
  const { go, toggle } = useExp.getState();
  const seen = completed.length;

  return (
    <>
      {/* compact rail */}
      <div className="absolute right-5 top-0 bottom-0 z-40 flex items-center pointer-events-none">
      <motion.nav className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-full py-3 px-1.5" style={{ background: 'rgba(5,10,28,0.55)', border: `1px solid ${X.line}`, backdropFilter: 'blur(10px)' }} animate={{ opacity: visible && !open ? 1 : 0, x: visible && !open ? 0 : 20 }} transition={{ duration: 0.35 }} aria-label="Chapters" aria-hidden={!visible || open}>
        <button onClick={() => toggle('navOpen')} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 mb-1" style={{ color: X.grey }} aria-label="Expand chapter navigator (N)" title="Chapters (N)" tabIndex={visible && !open ? 0 : -1}>
          <Icon name="chapters" size={18} />
        </button>
        {CHAPTERS.map((c, i) => {
          const now = i === chapter;
          const done = completed.includes(i);
          return (
            <button key={c.num} onClick={() => go(i)} className="group relative w-9 h-9 flex items-center justify-center" aria-label={`${c.num} ${c.nav}${now ? ', current' : done ? ', seen' : ''}`} aria-current={now ? 'true' : undefined} tabIndex={visible && !open ? 0 : -1}>
              {now ? <CurrentDot size={11} /> : done ? (
                <span className="w-[18px] h-[18px] rounded-full flex items-center justify-center" style={{ background: X.teal, color: X.navy }}><Icon name="check" size={11} stroke={3.5} /></span>
              ) : <span className="w-[12px] h-[12px] rounded-full" style={{ border: `2px solid ${X.dim}` }} />}
              <span className="pointer-events-none absolute right-11 whitespace-nowrap rounded-lg px-3 py-1.5 text-[14px] font-semibold opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity" style={{ background: 'rgba(5,10,28,0.92)', border: `1px solid ${X.line}` }}>
                <span className="mono mr-2" style={{ color: X.gold }}>{c.num}</span>{c.nav}
              </span>
            </button>
          );
        })}
      </motion.nav>
      </div>

      {/* expanded panel */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="absolute inset-0 z-40" style={{ background: 'rgba(2,5,14,0.45)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => toggle('navOpen')} />
            <motion.aside className="absolute right-0 top-0 bottom-0 z-50 w-[400px] flex flex-col p-7" style={{ background: 'linear-gradient(180deg, rgba(10,20,48,0.97), rgba(5,10,28,0.98))', borderLeft: `1px solid ${X.line}` }} initial={{ x: 420 }} animate={{ x: 0 }} exit={{ x: 420 }} transition={{ duration: 0.4, ease: EASE }} aria-label="Chapter navigator" role="dialog">
              <div className="flex items-center justify-between">
                <div className="mono text-[14px] tracking-[0.2em]" style={{ color: X.grey }}>CHAPTERS</div>
                <button onClick={() => toggle('navOpen')} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10" aria-label="Close navigator" style={{ color: X.grey }}><Icon name="cross" size={18} /></button>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                  <motion.div className="h-full rounded-full" style={{ background: X.teal }} animate={{ width: `${(seen / CHAPTERS.length) * 100}%` }} />
                </div>
                <span className="mono text-[13px]" style={{ color: X.grey }}>{seen} of {CHAPTERS.length} seen</span>
              </div>
              <ol className="mt-5 flex-1 overflow-auto -mx-2">
                {CHAPTERS.map((c, i) => {
                  const now = i === chapter;
                  const done = completed.includes(i);
                  return (
                    <li key={c.num}>
                      <button onClick={() => { go(i); toggle('navOpen'); }} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-white/5" style={{ background: now ? 'rgba(246,185,74,0.1)' : undefined }} aria-current={now ? 'true' : undefined}>
                        <span className="w-7 flex justify-center">{now ? <CurrentDot size={9} /> : done ? <span style={{ color: X.teal }}><Icon name="check" size={16} stroke={3} /></span> : <span className="w-[10px] h-[10px] rounded-full" style={{ border: `2px solid ${X.dim}` }} />}</span>
                        <span className="mono text-[15px] font-bold" style={{ color: now ? X.gold : X.grey }}>{c.num}</span>
                        <span className="flex-1">
                          <span className="block text-[17px] font-semibold" style={{ color: now ? X.paper : done ? '#D9DCE6' : X.grey }}>{c.nav}</span>
                          {now && <span className="block text-[13px]" style={{ color: X.grey }}>Step {step + 1} of {c.steps.length} · {c.steps[step]}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className="text-[13px] mt-3" style={{ color: X.dim }}>Keys 0 to 9 jump to a chapter. N toggles this panel.</div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
