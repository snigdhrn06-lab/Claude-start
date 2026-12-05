import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from './store';
import { getSim, proxy } from './sim/client';
import { buildCache } from './judge/scenes/cache';
import { Loading } from './shell/Loading';
import { Shell } from './shell/Shell';
import { Player } from './judge/Player';
import { Console } from './console/Console';
import { Sandbox } from './sandbox/Sandbox';
import { Evidence } from './evidence/Evidence';

export function App() {
  const status = useApp((s) => s.status);
  const mode = useApp((s) => s.mode);
  const seed = useApp((s) => s.seed);
  const scale = useApp((s) => s.scale);
  const set = useApp((s) => s.set);
  const started = useRef('');

  useEffect(() => {
    const key = `${seed}:${scale}`;
    if (started.current === key) return;
    started.current = key;
    set({ status: 'loading', data: null, cache: null });
    (async () => {
      try {
        await Promise.all([
          document.fonts.load('800 100px "Inter Variable"'),
          document.fonts.load('500 20px "Inter Variable"'),
          document.fonts.load('400 16px "JetBrains Mono"'),
          document.fonts.load('700 40px "Noto Sans Devanagari"', 'सेतु'),
        ]).catch(() => {});
        const { call, mode: simMode } = await getSim();
        const onProgress = (stage: string, frac: number, counters?: Record<string, number>) => set({ progress: { stage, frac, counters: counters ?? {} } });
        const data = await call.init({ seed, scale, someoneElse: false }, simMode === 'worker' ? proxy(onProgress) : onProgress);
        const cache = buildCache(data);
        set({ data, cache, simMode, status: 'ready' });
        (window as any).__ready = true;
      } catch (e) {
        console.error(e);
        set({ status: 'error', error: String(e) });
      }
    })();
  }, [seed, scale, set]);

  if (status !== 'ready') return <Loading />;
  return (
    <Shell>
      <AnimatePresence mode="wait">
        <motion.div key={mode} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
          {mode === 'judge' && <Player />}
          {mode === 'console' && <Console />}
          {mode === 'sandbox' && <Sandbox />}
          {mode === 'evidence' && <Evidence />}
        </motion.div>
      </AnimatePresence>
    </Shell>
  );
}
