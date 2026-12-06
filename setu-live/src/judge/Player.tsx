import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../store';
import { CUTS, Cut, FULL, fmtTime, holdTimes, locate } from './film';
import { FilmRenderer } from './frame';
import { CHAPTERS } from './script';
import { chapterThumbs } from './thumbs';
import { Icon } from '../ui/Icon';
import { initAudio, stopAudio, syncAudio } from './audio';
import { exploreTarget } from './explore';

const SPEEDS = [0.75, 1, 1.25, 1.5];
const FRAME = 1 / 30;

export function Player() {
  const data = useApp((s) => s.data)!;
  const cache = useApp((s) => s.cache)!;
  const filmReturn = useApp((s) => s.filmReturn);
  const set = useApp((s) => s.set);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<FilmRenderer | null>(null);
  const [cutId, setCutId] = useState(filmReturn?.cutId ?? 'full');
  const cut: Cut = useMemo(() => CUTS.find((c) => c.id === cutId) ?? FULL, [cutId]);
  const tRef = useRef(filmReturn?.t ?? 0);
  const dirty = useRef(true);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(1);
  const [captions, setCaptions] = useState(true);
  const captionsRef = useRef(true);
  const [controls, setControls] = useState(true);
  const controlsRef = useRef(true);
  const [bare, setBare] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState<null | 'speed' | 'cut'>(null);
  const [help, setHelp] = useState(false);
  const [, setTick] = useState(0);
  const [hover, setHover] = useState<{ x: number; t: number } | null>(null);
  const [recording, setRecording] = useState(false);
  const fillRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const previewRenderer = useRef<FilmRenderer | null>(null);
  const idleTimer = useRef<number>(0);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [exiting, setExiting] = useState<string | null>(null);
  // auto-hold: playback stops on each chapter's yellow dot, with the whole board on screen
  const [hold, setHold] = useState(true);
  const holdRef = useRef(true);
  const ambRef = useRef(0);
  const holds = useMemo(() => holdTimes(cut), [cut]);

  useEffect(() => { playingRef.current = playing; dirty.current = true; }, [playing]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { holdRef.current = hold && !recording; }, [hold, recording]);
  useEffect(() => { captionsRef.current = captions; dirty.current = true; }, [captions]);
  useEffect(() => { controlsRef.current = !bare && (controls || !playing); dirty.current = true; }, [controls, playing, bare]);
  useEffect(() => { tRef.current = Math.min(tRef.current, cut.total); dirty.current = true; }, [cut]);
  useEffect(() => { initAudio(); return () => stopAudio(); }, []);
  useEffect(() => {
    const id = window.setTimeout(() => setThumbs(chapterThumbs(data, cache)), 400);
    return () => window.clearTimeout(id);
  }, [data, cache]);

  // size the canvas to the window (device pixels, capped)
  useEffect(() => {
    const c = canvasRef.current!;
    const fit = () => {
      if (recording) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
      const cap = 2560 * 1440;
      if (w * h > cap) { const k = Math.sqrt(cap / (w * h)); w = Math.round(w * k); h = Math.round(h * k); }
      if (!rendererRef.current) rendererRef.current = new FilmRenderer(c);
      rendererRef.current.resize(w, h);
      dirty.current = true;
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [recording]);

  // the clock
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastUi = 0;
    let lastChapter = -1;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      ambRef.current += dt;
      if (playingRef.current) {
        const prev = tRef.current;
        let next = prev + dt * speedRef.current;
        if (cut.autoHold && holdRef.current) {
          const h = holdTimes(cut).find((x) => x > prev + 1e-4 && x <= next);
          if (h !== undefined) { next = h; playingRef.current = false; setPlaying(false); }
        }
        tRef.current = next;
        if (tRef.current >= cut.total) { tRef.current = cut.total - 1e-3; playingRef.current = false; setPlaying(false); }
      }
      // the board stays alive while held, so every frame is drawn
      dirty.current = true;
      const r = rendererRef.current;
      if (r && dirty.current) {
        dirty.current = false;
        const L = r.render(cut, tRef.current, data, cache, { captions: captionsRef.current, captionLift: controlsRef.current ? 96 : 0, grain: true, amb: ambRef.current });
        if (L.seg.chapter !== lastChapter) { lastChapter = L.seg.chapter; setTick((x) => x + 1); }
        syncAudio(playingRef.current, L.seg.chapter, L.scene, speedRef.current, true);
      }
      if (fillRef.current) fillRef.current.style.width = `${(tRef.current / cut.total) * 100}%`;
      if (timeRef.current) timeRef.current.textContent = `${fmtTime(tRef.current)} / ${fmtTime(cut.total)}`;
      if (now - lastUi > 250) { lastUi = now; setTick((x) => x + 1); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cut, data, cache]);

  const seek = useCallback((t: number) => { tRef.current = Math.max(0, Math.min(cut.total - 1e-3, t)); dirty.current = true; }, [cut]);
  // hook for the screenshot script and the README's presenter tips
  useEffect(() => {
    (window as any).__film = { seek: (t: number) => seek(t), total: cut.total, holds, setCut: (id: string) => setCutId(id), captions: (on: boolean) => setCaptions(on), hideControls: () => setBare(true) };
  }, [seek, cut, holds]);
  const L = locate(cut, tRef.current);
  /** Play/pause. Playing from a hold moves straight on to the next chapter. */
  const togglePlay = useCallback(() => {
    if (playingRef.current) { setPlaying(false); return; }
    const t = tRef.current;
    const k = holds.findIndex((h) => Math.abs(h - t) < 0.06);
    if (k >= 0 && cut.autoHold && holdRef.current && k < cut.segments.length - 1) { tRef.current = cut.segments[k + 1].start + 0.001; dirty.current = true; }
    else if (t >= cut.total - 0.05) { tRef.current = 0; }
    setPlaying(true);
  }, [holds, cut]);
  const jumpBoard = (k: number) => { const s = cut.segments[Math.max(0, Math.min(cut.segments.length - 1, k))]; seek(s.start + s.hold); setPlaying(false); };
  const jumpSeg = (k: number) => { const s = cut.segments[Math.max(0, Math.min(cut.segments.length - 1, k))]; seek(s.start + 0.001); };

  const poke = useCallback(() => {
    setControls(true);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => { setControls(false); setMenu(null); }, 2500);
  }, []);
  useEffect(() => { poke(); }, [poke]);

  const explore = useCallback(() => {
    setPlaying(false);
    const tgt = exploreTarget(L.seg.chapter, L.scene, data);
    const snap = canvasRef.current?.toDataURL('image/jpeg', 0.7) ?? null;
    setExiting(snap);
    set({ filmReturn: { cutId: cut.id, t: tRef.current } });
    window.setTimeout(() => set({ mode: 'console', ...tgt }), 380);
  }, [L.seg.chapter, L.scene, data, set, cut.id]);

  const toggleFs = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); };

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key;
      const segIdx = locate(cut, tRef.current).index;
      if (k === ' ' || k === 'k' || k === 'K') { e.preventDefault(); togglePlay(); }
      else if (k === 'h' || k === 'H') setHold((h) => !h);
      else if (k === 'b' || k === 'B') jumpBoard(segIdx);
      else if (k === 'ArrowLeft' && e.shiftKey) jumpSeg(segIdx - (tRef.current - cut.segments[segIdx].start < 1.5 ? 1 : 0));
      else if (k === 'ArrowRight' && e.shiftKey) jumpSeg(segIdx + 1);
      else if (k === 'ArrowLeft') seek(tRef.current - 5);
      else if (k === 'ArrowRight') seek(tRef.current + 5);
      else if (k === 'j' || k === 'J') seek(tRef.current - 10);
      else if (k === 'l' || k === 'L') seek(tRef.current + 10);
      else if (/^[0-9]$/.test(k)) { const n = k === '0' ? 10 : Number(k) - 1; const idx = cut.segments.findIndex((s) => s.chapter === (k === '0' ? 10 : n)); if (idx >= 0) jumpSeg(idx); else if (n < cut.segments.length) jumpSeg(n); }
      else if (k === 'c' || k === 'C') setCaptions((c) => !c);
      else if (k === 'f' || k === 'F') toggleFs();
      else if (k === 'e' || k === 'E') explore();
      else if (k === ',') { setPlaying(false); seek(tRef.current - FRAME); }
      else if (k === '.') { setPlaying(false); seek(tRef.current + FRAME); }
      else if (k === '?') setHelp((h) => !h);
      else if (k === 'Escape') { setHelp(false); setDrawer(false); setMenu(null); }
      else return;
      poke();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cut, seek, explore, poke, togglePlay]);

  // record film (hidden button in settings dispatches this event)
  useEffect(() => {
    const onRec = () => {
      const c = canvasRef.current!;
      const r = rendererRef.current!;
      if (!('MediaRecorder' in window)) { alert('Recording needs MediaRecorder support.'); return; }
      setRecording(true);
      r.resize(1920, 1080);
      seek(0);
      setCaptions(true);
      const stream = c.captureStream(60);
      const chunks: Blob[] = [];
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 16_000_000 });
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        const url = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `setu-live-${cut.id}-1080p.webm`;
        a.click();
        setRecording(false);
      };
      rec.start(1000);
      setSpeed(1);
      setPlaying(true);
      const check = window.setInterval(() => { if (!playingRef.current) { window.clearInterval(check); rec.stop(); } }, 300);
    };
    window.addEventListener('setu:record', onRec);
    return () => window.removeEventListener('setu:record', onRec);
  }, [cut, seek]);

  // hover preview: a live mini render of that moment
  useEffect(() => {
    if (!hover || !previewRef.current) return;
    const id = requestAnimationFrame(() => {
      if (!previewRenderer.current) previewRenderer.current = new FilmRenderer(previewRef.current!);
      previewRenderer.current.resize(320, 180);
      previewRenderer.current.render(cut, hover.t, data, cache, { captions: false, captionLift: 0, grain: false });
    });
    return () => cancelAnimationFrame(id);
  }, [hover, cut, data, cache]);

  const tFromEvent = (clientX: number) => {
    const r = trackRef.current!.getBoundingClientRect();
    return ((clientX - r.left) / r.width) * cut.total;
  };
  const dragging = useRef(false);
  const onTrackDown = (e: React.PointerEvent) => {
    dragging.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    seek(tFromEvent(e.clientX));
  };
  const onTrackMove = (e: React.PointerEvent) => {
    const t = Math.max(0, Math.min(cut.total, tFromEvent(e.clientX)));
    const r = trackRef.current!.getBoundingClientRect();
    setHover({ x: e.clientX - r.left, t });
    if (dragging.current) seek(t);
  };
  const onTrackUp = () => { dragging.current = false; };

  const hoverSeg = hover ? locate(cut, hover.t).seg : null;
  const atEnd = cut.id === 'full' && L.seg.chapter === 10 && L.scene >= CHAPTERS[10].build;
  const curIdx = L.index;

  return (
    <div className={`fixed inset-0 bg-black ${!controls && playing ? 'cursor-none' : ''}`} onMouseMove={poke} onClick={() => setMenu(null)}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" onClick={(e) => { e.stopPropagation(); togglePlay(); poke(); }} />

      {/* explore transition: the frame zooms away into the console */}
      <AnimatePresence>
        {exiting && (
          <motion.img src={exiting} className="absolute inset-0 w-full h-full object-cover pointer-events-none" initial={{ opacity: 1, scale: 1 }} animate={{ opacity: 0, scale: 1.18 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} />
        )}
      </AnimatePresence>

      {atEnd && (
        <motion.button initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="absolute left-1/2 -translate-x-1/2 btn btn-gold text-xl px-7 py-4" style={{ bottom: controls ? 200 : 120 }} onClick={(e) => { e.stopPropagation(); explore(); }}>
          Explore the live system <Icon name="arrowRight" size={22} />
        </motion.button>
      )}

      {/* bottom bar */}
      <div className={`absolute left-0 right-0 bottom-0 transition-opacity duration-300 ${!bare && (controls || !playing) ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={(e) => e.stopPropagation()}>
        <div className="mx-0 glass rounded-none border-x-0 border-b-0" style={{ height: 96, background: 'rgba(10,14,28,.72)' }}>
          {/* track */}
          <div className="relative px-10 pt-3">
            <div ref={trackRef} className="relative h-6 cursor-pointer select-none" onPointerDown={onTrackDown} onPointerMove={onTrackMove} onPointerUp={onTrackUp} onPointerLeave={() => setHover(null)}>
              <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[6px] rounded-full bg-white/10" />
              <div className="absolute top-1/2 -translate-y-1/2 h-[6px] rounded-full bg-white/[0.07]" style={{ left: `${(cut.segments[curIdx].start / cut.total) * 100}%`, width: `${(cut.segments[curIdx].duration / cut.total) * 100}%`, boxShadow: '0 0 0 1px rgba(246,185,74,0.25)' }} />
              <div ref={fillRef} className="absolute left-0 top-1/2 -translate-y-1/2 h-[6px] rounded-full" style={{ background: '#F4EFE6' }} />
              {cut.segments.map((s, k) => {
                const left = `${(holds[k] / cut.total) * 100}%`;
                if (k === curIdx)
                  return (
                    <div key={k} className="absolute top-1/2" style={{ left }}>
                      <span className="chapter-ring absolute left-0 top-0 w-[14px] h-[14px] rounded-full" style={{ background: 'rgba(246,185,74,0.55)' }} />
                      <span className="chapter-dot-current absolute left-0 top-0 w-[14px] h-[14px] rounded-full" style={{ background: '#F6B94A', boxShadow: '0 0 14px 3px rgba(246,185,74,0.65)' }} />
                    </div>
                  );
                return <span key={k} className="absolute top-1/2 w-[11px] h-[11px] rounded-full -translate-x-1/2 -translate-y-1/2" style={{ left, background: tRef.current >= holds[k] ? '#F4EFE6' : 'transparent', border: tRef.current >= holds[k] ? 'none' : '2px solid rgba(244,239,230,0.7)' }} />;
              })}
              {hover && hoverSeg && (
                <div className="absolute bottom-9 -translate-x-1/2 glass rounded-2xl p-2 w-[336px] pointer-events-none" style={{ left: Math.max(170, Math.min(hover.x, (trackRef.current?.clientWidth ?? 0) - 170)) }}>
                  <canvas ref={previewRef} width={320} height={180} className="rounded-xl w-[320px] h-[180px] bg-black" />
                  <div className="px-1 pt-2 pb-1">
                    <div className="flex justify-between text-[13px] mono text-mute"><span>{hoverSeg.num}</span><span>{fmtTime(hover.t)}</span></div>
                    <div className="text-[17px] font-semibold leading-tight">{hoverSeg.title}</div>
                    <div className="text-[14px] text-mute leading-snug">{hoverSeg.summary}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
          {/* controls */}
          <div className="flex items-center justify-between px-8 pt-1">
            <div className="flex items-center gap-1">
              <CtlBtn label={playing ? 'Pause (Space)' : 'Play (Space)'} onClick={togglePlay} icon={playing ? 'pause' : 'play'} big />
              <CtlBtn label="Back 10 s (J)" onClick={() => seek(tRef.current - 10)} icon="rewind" />
              <CtlBtn label="Forward 10 s (L)" onClick={() => seek(tRef.current + 10)} icon="forward" />
              <CtlBtn label="Previous chapter (Shift ←)" onClick={() => jumpSeg(curIdx - (tRef.current - cut.segments[curIdx].start < 1.5 ? 1 : 0))} icon="prev" />
              <CtlBtn label="Next chapter (Shift →)" onClick={() => jumpSeg(curIdx + 1)} icon="next" />
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 flex items-baseline gap-4">
              <span className="text-[18px] font-semibold"><span className="mono text-gold mr-2">{L.seg.num}</span>· {L.seg.title}</span>
              <span ref={timeRef} className="mono text-[15px] text-mute" />
            </div>
            <div className="flex items-center gap-1 relative">
              {cut.autoHold && <button className={`btn !px-3 !py-1.5 text-[14px] ${hold ? 'text-gold' : ''}`} title="Stop on each yellow dot (H)" onClick={(e) => { e.stopPropagation(); setHold((h) => !h); }}>{hold ? '● Hold at dots' : '○ Hold off'}</button>}
              <CtlBtn label="Captions (C)" onClick={() => setCaptions((c) => !c)} icon="cc" active={captions} />
              <button className="btn !px-3 !py-1.5 mono text-[14px]" onClick={(e) => { e.stopPropagation(); setMenu(menu === 'speed' ? null : 'speed'); }}>{speed}×</button>
              <button className="btn !px-3 !py-1.5 text-[14px]" onClick={(e) => { e.stopPropagation(); setMenu(menu === 'cut' ? null : 'cut'); }}>{cut.id === 'full' ? `Full · builds ${fmtTime(cut.total)}` : cut.id === 'express' ? 'Express (2:00)' : 'Q&A clip'}</button>
              <CtlBtn label="Chapters" onClick={() => setDrawer((d) => !d)} icon="chapters" />
              <button className="btn btn-teal !py-1.5 text-[14px]" onClick={explore} title="Pause and explore (E)"><Icon name="explore" size={18} />Pause and explore</button>
              <CtlBtn label="Fullscreen (F)" onClick={toggleFs} icon="fullscreen" />
              {menu === 'speed' && (
                <div className="absolute bottom-14 right-[330px] glass rounded-xl p-1 flex flex-col" onClick={(e) => e.stopPropagation()}>
                  {SPEEDS.map((s) => <button key={s} className={`px-4 py-2 rounded-lg text-left mono hover:bg-white/10 ${s === speed ? 'text-gold' : ''}`} onClick={() => { setSpeed(s); setMenu(null); }}>{s}×</button>)}
                </div>
              )}
              {menu === 'cut' && (
                <div className="absolute bottom-14 right-[200px] glass rounded-xl p-1 flex flex-col w-[340px]" onClick={(e) => e.stopPropagation()}>
                  {CUTS.map((c) => (
                    <button key={c.id} className={`px-4 py-2 rounded-lg text-left hover:bg-white/10 ${c.id === cut.id ? 'text-gold' : ''}`} onClick={() => { setCutId(c.id); tRef.current = 0; dirty.current = true; setMenu(null); setPlaying(true); }}>
                      <div className="text-[15px] font-semibold">{c.id === 'full' ? 'Full' : c.id === 'express' ? 'Express' : 'Q&A · ' + c.name}</div>
                      <div className="text-[13px] text-mute mono">{fmtTime(c.total)}{c.id.startsWith('qa') ? ' · ' + c.segments[0].title : ''}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* chapters drawer */}
      <AnimatePresence>
        {drawer && (
          <motion.div initial={{ x: 480 }} animate={{ x: 0 }} exit={{ x: 480 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} className="absolute right-0 top-0 bottom-[96px] w-[460px] glass rounded-none border-y-0 border-r-0 overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h2 className="text-xl font-bold">Chapters</h2><button className="btn !px-2 !py-1" onClick={() => setDrawer(false)}><Icon name="cross" size={18} /></button></div>
            {cut.segments.map((s, k) => (
              <button key={k} className={`w-full flex gap-3 p-2 rounded-xl text-left hover:bg-white/5 ${k === curIdx ? 'bg-white/[0.06] ring-1 ring-gold/40' : ''}`} onClick={() => { jumpBoard(k); setDrawer(false); }}>
                <div className="w-[150px] h-[84px] rounded-lg bg-black overflow-hidden shrink-0">{thumbs[s.chapter] && <img src={thumbs[s.chapter]} className="w-full h-full object-cover" />}</div>
                <div className="min-w-0">
                  <div className="mono text-[13px] text-mute">{s.num} · build {Math.round(s.hold)} s</div>
                  <div className="font-semibold text-[16px] leading-tight">{s.title}</div>
                  <div className="text-[13px] text-mute leading-snug mt-0.5">{s.summary}</div>
                </div>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {help && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center" onClick={() => setHelp(false)}>
          <div className="glass rounded-3xl p-8 w-[620px]">
            <h2 className="text-2xl font-bold mb-4">Keyboard</h2>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-[17px]">
              {[['Space / K', 'Play, or move on from a dot'], ['H', 'Hold at yellow dots on or off'], ['B', 'Jump to this chapter\'s full board'], ['← / →', 'Back or forward 5 s'], ['Shift + ← / →', 'Previous or next chapter'], ['J / L', 'Back or forward 10 s'], ['1 to 9, 0', 'Jump to chapter'], ['C', 'Captions'], ['F', 'Fullscreen'], ['E', 'Pause and explore'], [', and .', 'Frame step when paused'], ['?', 'This overlay']].map(([k, v]) => (
                <div key={k} className="contents"><span className="mono text-gold">{k}</span><span>{v}</span></div>
              ))}
            </div>
          </div>
        </div>
      )}
      {recording && <div className="absolute top-6 left-1/2 -translate-x-1/2 glass rounded-full px-4 py-2 mono text-ember text-sm">● Recording the film to .webm</div>}
    </div>
  );
}

function CtlBtn({ icon, onClick, label, big, active }: { icon: Parameters<typeof Icon>[0]['name']; onClick: () => void; label: string; big?: boolean; active?: boolean }) {
  return (
    <button title={label} aria-label={label} onClick={(e) => { e.stopPropagation(); onClick(); }} className={`rounded-xl hover:bg-white/10 flex items-center justify-center ${big ? 'w-12 h-12' : 'w-10 h-10'} ${active ? 'text-gold' : 'text-paper'}`}>
      <Icon name={icon} size={big ? 26 : 20} />
    </button>
  );
}
