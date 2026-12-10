import { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from '../ui/Icon';
import { IconName } from '../ui/iconPaths';
import { EASE, X } from './kit';
import { CHAPTERS, LAST, lastStep } from './meta';
import { overall, useExp } from './state';

function B({ icon, label, onClick, disabled, active, children, wide }: { icon?: IconName; label: string; onClick: () => void; disabled?: boolean; active?: boolean; children?: ReactNode; wide?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} title={label} aria-label={label} className={`h-11 ${wide ? 'px-3.5 gap-2' : 'w-11'} rounded-xl flex items-center justify-center transition-colors disabled:opacity-30 hover:bg-white/10`} style={{ color: active ? X.gold : X.paper, background: active ? 'rgba(246,185,74,0.12)' : undefined }}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  );
}
const Sep = () => <span className="w-px h-7 mx-1.5" style={{ background: X.line }} />;

export function Controls({ visible, fullscreen, onFullscreen }: { visible: boolean; fullscreen: boolean; onFullscreen: () => void }) {
  const s = useExp();
  const m = CHAPTERS[s.chapter];
  const atStart = s.chapter === 0 && s.step === 0;
  const atEnd = s.chapter === LAST && s.step === lastStep(LAST);
  const p = overall(s.chapter, s.step);

  return (
    <>
      {/* always there, even with chrome hidden: a thin progress line */}
      <div className="absolute left-0 right-0 bottom-0 h-[3px] z-30" style={{ background: 'rgba(255,255,255,0.06)' }} aria-hidden>
        <motion.div className="h-full" style={{ background: X.gold }} animate={{ width: `${p * 100}%` }} transition={{ duration: 0.6, ease: EASE }} />
      </div>
      <AnimatePresence>
        {visible && (
          <motion.div className="absolute left-0 right-0 bottom-5 z-40 flex justify-center pointer-events-none" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} transition={{ duration: 0.3, ease: EASE }}>
            <div className="pointer-events-auto flex items-center rounded-2xl px-2 py-1.5" style={{ background: 'rgba(6,12,32,0.86)', border: `1px solid ${X.line}`, backdropFilter: 'blur(16px)', boxShadow: '0 20px 60px -20px rgba(0,0,0,0.8)' }} role="toolbar" aria-label="Presentation controls">
              <B icon="chapters" label="Chapters (N)" onClick={() => s.toggle('navOpen')} active={s.navOpen} />
              <Sep />
              <B icon="prev" label="Previous chapter (Shift + ←)" onClick={s.prevChapter} disabled={atStart} />
              <B icon="back" label="Previous step (←)" onClick={s.prev} disabled={atStart} />
              <button onClick={() => s.toggle('playing')} className="h-12 w-12 mx-1 rounded-full flex items-center justify-center" style={{ background: X.gold, color: X.navy }} aria-label={s.playing ? 'Pause (Space)' : 'Play (Space)'} title={s.playing ? 'Pause (Space)' : 'Play (Space)'}>
                <Icon name={s.playing ? 'pause' : 'play'} size={22} stroke={2.4} />
              </button>
              <B icon="arrowRight" label="Next step (→)" onClick={s.next} disabled={atEnd} />
              <B icon="next" label="Next chapter (Shift + →)" onClick={s.nextChapter} disabled={s.chapter === LAST} />
              <Sep />
              <div className="px-3 min-w-[300px]">
                <div className="flex items-center gap-2 text-[14px]">
                  <span className="mono font-bold" style={{ color: X.gold }}>{m.num}</span>
                  <span className="font-semibold">{m.nav}</span>
                  <span className="ml-auto mono text-[12px]" style={{ color: X.grey }}>{s.step + 1}/{m.steps.length}</span>
                </div>
                <div className="flex gap-1 mt-1.5" aria-label={`Step ${s.step + 1} of ${m.steps.length}: ${m.steps[s.step]}`}>
                  {m.steps.map((st, i) => (
                    <button key={st} onClick={() => s.setStep(i)} title={st} aria-label={`Step ${i + 1}: ${st}`} className="h-[6px] flex-1 rounded-full transition-colors" style={{ background: i < s.step ? 'rgba(246,185,74,0.6)' : i === s.step ? X.gold : 'rgba(255,255,255,0.12)' }} />
                  ))}
                </div>
                <div className="text-[12px] mt-1 truncate" style={{ color: X.grey }}>{m.steps[s.step]}</div>
              </div>
              <Sep />
              <B icon="rewind" label="Replay chapter (R)" onClick={s.replay} />
              <B icon="dashedCircle" label="Restart from 00 (Home)" onClick={s.restart} />
              <Sep />
              <B label={`Walkthrough: ${s.walk === 'presenter' ? 'presenter-controlled' : 'self-guided'} (P to switch)`} onClick={() => s.setWalk(s.walk === 'presenter' ? 'guided' : 'presenter')} wide>
                <span className="mono text-[12px] font-bold tracking-[0.1em] uppercase">{s.walk === 'presenter' ? 'Presenter' : 'Guided'}</span>
              </B>
              <B label="Keyboard shortcuts (?)" onClick={() => s.toggle('help')} active={s.help} wide><span className="mono text-[17px] font-bold">?</span></B>
              <B icon="fullscreen" label={fullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'} onClick={onFullscreen} active={fullscreen} />
              <B icon="cross" label="Exit to the opening screen (Esc)" onClick={s.exit} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const KEYS: [string, string][] = [
  ['Space', 'Play or pause'],
  ['→  or  Page Down', 'Next step, then next chapter'],
  ['←  or  Page Up', 'Previous step'],
  ['Shift + →  /  ←', 'Next or previous chapter'],
  ['0 – 9', 'Jump to a chapter'],
  ['N', 'Chapter navigator'],
  ['R', 'Replay this chapter'],
  ['Home', 'Restart from 00'],
  ['P', 'Presenter-controlled or self-guided'],
  ['F', 'Fullscreen'],
  ['Esc', 'Close a panel, leave fullscreen, or return to the opening'],
  ['?  or  H', 'Show or hide this guide'],
];

export function Help() {
  const open = useExp((s) => s.help);
  const toggle = useExp((s) => s.toggle);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="absolute inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(2,5,14,0.6)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => toggle('help')}>
          <motion.div className="rounded-3xl p-8 w-[620px]" style={{ background: 'rgba(10,20,48,0.97)', border: `1px solid ${X.line}` }} initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Keyboard shortcuts">
            <div className="flex items-center justify-between">
              <div className="text-[24px] font-bold">Keyboard shortcuts</div>
              <button onClick={() => toggle('help')} aria-label="Close shortcuts" className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10" style={{ color: X.grey }}><Icon name="cross" size={18} /></button>
            </div>
            <dl className="mt-5 grid gap-y-2.5" style={{ gridTemplateColumns: '210px 1fr' }}>
              {KEYS.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt><kbd className="mono text-[14px] rounded-md px-2 py-1" style={{ background: 'rgba(255,255,255,0.08)', border: `1px solid ${X.line}` }}>{k}</kbd></dt>
                  <dd className="text-[16px]" style={{ color: '#D9DCE6' }}>{v}</dd>
                </div>
              ))}
            </dl>
            <div className="text-[14px] mt-5" style={{ color: X.grey }}>Presentation clickers that send Page Down and Page Up work too. Shortcuts are ignored while typing in a field.</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
