import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Backdrop } from './Backdrop';
import { CHAPTER_VIEWS } from './chapters';
import { Controls, Help } from './Controls';
import { EASE, Stage, X } from './kit';
import { CHAPTERS, LAST, lastStep } from './meta';
import { Navigator } from './Navigator';
import { Opening } from './Opening';
import { overall, readLink, useExp } from './state';

// The Setu Experience: an interactive, presenter-controlled walk through ten chapters.
// This component owns the frame (stage, backdrop, chrome), the keyboard, fullscreen,
// the play timer and the #ch=…&s=… link. Each chapter lives in ./chapters.

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  if (!el) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
};

export function Experience() {
  const s = useExp();
  const [chrome, setChrome] = useState(true);
  const [fs, setFs] = useState(!!document.fullscreenElement);
  const hideId = useRef(0);

  // direct chapter access from the link, once on mount and whenever the hash is edited by hand
  useEffect(() => {
    const apply = () => {
      const l = readLink();
      if (!l) return;
      const st = useExp.getState();
      if (st.phase !== 'show' || st.chapter !== l.chapter || st.step !== l.step) st.go(l.chapter, l.step);
    };
    apply();
    window.addEventListener('hashchange', apply);
    return () => {
      window.removeEventListener('hashchange', apply);
      history.replaceState(null, '', location.pathname + location.search);
    };
  }, []);

  // keep the link in step with where we are
  useEffect(() => {
    const url = location.pathname + location.search + (s.phase === 'show' ? `#ch=${s.chapter}&s=${s.step}` : '');
    if (url !== location.pathname + location.search + location.hash) history.replaceState(null, '', url);
  }, [s.phase, s.chapter, s.step]);

  // play: one step per dwell. Presenter mode stops at the end of a chapter; self-guided carries on.
  useEffect(() => {
    if (!s.playing || s.phase !== 'show') return;
    const id = window.setTimeout(() => {
      const st = useExp.getState();
      const endOfChapter = st.step === lastStep(st.chapter);
      if (endOfChapter && (st.walk === 'presenter' || st.chapter === LAST)) st.setPlaying(false);
      else st.next();
    }, CHAPTERS[s.chapter].dwell * 1000 * (s.step === lastStep(s.chapter) ? 1.4 : 1));
    return () => window.clearTimeout(id);
  }, [s.playing, s.phase, s.chapter, s.step, s.walk, s.nonce]);

  // presenter mode: chrome appears on demand and fades after 2.5 s of stillness
  const poke = useCallback(() => {
    setChrome(true);
    window.clearTimeout(hideId.current);
    if (useExp.getState().walk === 'presenter') hideId.current = window.setTimeout(() => setChrome(false), 2500);
  }, []);
  useEffect(() => {
    poke();
    window.addEventListener('mousemove', poke);
    return () => { window.removeEventListener('mousemove', poke); window.clearTimeout(hideId.current); };
  }, [poke, s.walk]);

  // fullscreen
  useEffect(() => {
    const f = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  const toggleFs = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      const st = useExp.getState();
      const k = e.key;
      if (k === '?' || k === 'h' || k === 'H') { st.toggle('help'); e.preventDefault(); return; }
      if (k === 'f' || k === 'F') { toggleFs(); e.preventDefault(); return; }
      if (k === 'Escape') {
        if (st.help) st.toggle('help');
        else if (st.navOpen) st.toggle('navOpen');
        else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        else if (st.phase === 'show') st.exit();
        return;
      }
      if (st.phase === 'opening') {
        if (k === 'Enter' || k === ' ') { e.preventDefault(); st.saved && (st.saved.chapter > 0 || st.saved.step > 0) ? st.resume() : st.begin(); }
        return;
      }
      if (st.help) return;
      let handled = true;
      if (k === ' ') st.toggle('playing');
      else if ((k === 'ArrowRight' && e.shiftKey)) st.nextChapter();
      else if ((k === 'ArrowLeft' && e.shiftKey)) st.prevChapter();
      else if (k === 'ArrowRight' || k === 'PageDown') st.next();
      else if (k === 'ArrowLeft' || k === 'PageUp') st.prev();
      else if (k === 'n' || k === 'N') st.toggle('navOpen');
      else if (k === 'r' || k === 'R') st.replay();
      else if (k === 'Home') st.restart();
      else if (k === 'p' || k === 'P') st.setWalk(st.walk === 'presenter' ? 'guided' : 'presenter');
      else if (/^[0-9]$/.test(k)) st.go(Number(k));
      else handled = false;
      if (handled) { e.preventDefault(); poke(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleFs, poke]);

  // test and screenshot hook
  useEffect(() => {
    (window as unknown as { __exp: unknown }).__exp = { state: () => useExp.getState(), chapters: CHAPTERS.map((c) => ({ num: c.num, steps: c.steps.length })) };
  }, []);

  const View = CHAPTER_VIEWS[s.chapter];
  const showChrome = s.phase === 'show' && (s.walk === 'guided' || chrome || s.navOpen);
  const finale = s.chapter === LAST && s.step === lastStep(LAST);

  return (
    <MotionConfig reducedMotion="user">
      <div className="absolute inset-0 overflow-hidden" style={{ background: X.navy, cursor: s.phase === 'show' && s.walk === 'presenter' && !chrome ? 'none' : undefined }}>
        <Stage>
          <Backdrop progress={s.phase === 'show' ? overall(s.chapter, s.step) : 0} chapter={s.phase === 'show' ? s.chapter : 0} />
          <AnimatePresence mode="wait">
            {s.phase === 'opening' ? (
              <motion.div key="opening" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }} transition={{ duration: 0.6, ease: EASE }}>
                <Opening />
              </motion.div>
            ) : (
              <motion.div key={`ch${s.chapter}-${s.nonce}`} className="absolute inset-0" initial={{ opacity: 0, x: 70 * s.dir, filter: 'blur(6px)' }} animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, x: -70 * s.dir, filter: 'blur(6px)' }} transition={{ duration: 0.55, ease: EASE }}>
                {!finale && <div className="absolute left-[120px] top-[26px] mono text-[15px] tracking-[0.14em]" style={{ color: X.dim }}>ILLUSTRATIVE SIMULATION · PROPOSED SETU WORKFLOW</div>}
                <View step={s.step} setStep={s.setStep} next={s.next} playing={s.playing} />
              </motion.div>
            )}
          </AnimatePresence>
        </Stage>

        {s.phase === 'show' && (
          <>
            {/* discreet title for presenter mode when the chrome is hidden */}
            <AnimatePresence>
              {!showChrome && (
                <motion.div className="absolute left-6 bottom-4 z-30 mono text-[13px] tracking-[0.12em]" style={{ color: X.dim }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {CHAPTERS[s.chapter].num} · {CHAPTERS[s.chapter].nav.toUpperCase()} · {s.step + 1}/{CHAPTERS[s.chapter].steps.length}
                </motion.div>
              )}
            </AnimatePresence>
            <Navigator visible={showChrome} />
            <Controls visible={showChrome} fullscreen={fs} onFullscreen={toggleFs} />
            {s.walk === 'guided' && !s.playing && (
              <div className="absolute left-6 bottom-6 z-30 text-[13px] mono" style={{ color: X.grey }}>Self-guided · press Space to play, → for the next step</div>
            )}
          </>
        )}
        <Help />
      </div>
    </MotionConfig>
  );
}
