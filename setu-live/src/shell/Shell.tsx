import { ReactNode, useEffect, useState } from 'react';
import { useApp, Mode } from '../store';
import { Icon } from '../ui/Icon';
import { IconName } from '../ui/iconPaths';
import { HISTORY_MONTHS, SCALES } from '../config';

const MODES: { id: Mode; label: string; icon: IconName }[] = [
  { id: 'judge', label: 'Judge Mode', icon: 'film' },
  { id: 'console', label: 'Live console', icon: 'console' },
  { id: 'sandbox', label: 'Sandbox', icon: 'sliders' },
  { id: 'evidence', label: 'Evidence', icon: 'book' },
];

export function Shell({ children }: { children: ReactNode }) {
  const mode = useApp((s) => s.mode);
  const month = useApp((s) => s.month);
  const presenter = useApp((s) => s.presenter);
  const set = useApp((s) => s.set);
  const [idle, setIdle] = useState(false);
  const [railShow, setRailShow] = useState(true);
  const [settings, setSettings] = useState(false);

  useEffect(() => {
    let id = 0;
    const move = () => {
      setIdle(false);
      setRailShow(true);
      window.clearTimeout(id);
      id = window.setTimeout(() => { setIdle(true); setRailShow(false); }, mode === 'judge' ? 2500 : 2000);
    };
    move();
    window.addEventListener('mousemove', move);
    return () => { window.removeEventListener('mousemove', move); window.clearTimeout(id); };
  }, [mode]);

  const judge = mode === 'judge';
  const live = month - HISTORY_MONTHS;
  return (
    <div className={`fixed inset-0 ${presenter ? 'presenter' : ''} ${presenter && idle ? 'idle' : ''}`}>
      <div className={`absolute inset-0 ${judge ? '' : 'pl-[76px]'}`}>{children}</div>
      {/* left rail */}
      <nav className={`absolute left-0 top-0 bottom-0 w-[76px] flex flex-col items-center gap-2 pt-6 z-30 transition-opacity duration-300 ${judge ? (railShow ? 'opacity-100' : 'opacity-0 pointer-events-none') : 'opacity-100'} ${judge ? 'bg-transparent' : 'bg-ink-900 border-r hair'}`} style={judge ? { bottom: 96 } : undefined}>
        <div className="deva text-gold text-[26px] font-bold mb-4 select-none" title="Setu">सेतु</div>
        {MODES.map((m) => (
          <button key={m.id} title={m.label} aria-label={m.label} onClick={() => set({ mode: m.id })} className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${mode === m.id ? 'bg-white/10 text-gold' : 'text-paper/80 hover:bg-white/5'}`}>
            <Icon name={m.icon} size={22} />
          </button>
        ))}
        <div className="flex-1" />
        <button title="Settings" aria-label="Settings" onClick={() => setSettings((s) => !s)} className="w-12 h-12 rounded-2xl flex items-center justify-center text-paper/70 hover:bg-white/5 mb-4"><Icon name="gear" size={22} /></button>
      </nav>
      {/* top right: always visible */}
      <div className="absolute top-5 right-6 z-40 flex items-center gap-3 pointer-events-none">
        {!judge && (
          <div className="glass rounded-full px-4 py-1.5 text-[14px] pointer-events-auto">
            <span className="mono">Month {month}</span>
            <span className="text-mute"> · {live > 0 ? `Setu live for ${live} month${live === 1 ? '' : 's'}` : 'before go-live'}</span>
          </div>
        )}
        <div className="rounded-full px-4 py-1.5 mono text-[13px] tracking-[0.14em] text-gold-soft border border-gold/40 bg-ink-950/70 backdrop-blur" title="Everything here is a simulation on synthetic data">SIMULATION · SYNTHETIC DATA</div>
      </div>
      {settings && <Settings onClose={() => setSettings(false)} />}
    </div>
  );
}

function Settings({ onClose }: { onClose: () => void }) {
  const seed = useApp((s) => s.seed);
  const scale = useApp((s) => s.scale);
  const presenter = useApp((s) => s.presenter);
  const simMode = useApp((s) => s.simMode);
  const set = useApp((s) => s.set);
  const [seedIn, setSeedIn] = useState(String(seed));
  return (
    <div className="absolute left-[86px] bottom-6 z-50 glass rounded-2xl p-5 w-[360px] text-[15px]" onMouseLeave={onClose}>
      <div className="font-bold text-lg mb-3">Settings</div>
      <label className="block text-mute text-[13px] mb-1">Seed</label>
      <div className="flex gap-2 mb-4">
        <input value={seedIn} onChange={(e) => setSeedIn(e.target.value)} className="flex-1 bg-black/30 border hair rounded-lg px-3 py-2 mono" />
        <button className="btn" onClick={() => { const v = Number(seedIn) || 159; localStorage.setItem('setu.seed', String(v)); set({ seed: v, mode: 'judge' }); onClose(); }}>Apply</button>
      </div>
      <label className="block text-mute text-[13px] mb-1">Scale</label>
      <div className="flex gap-2 mb-4">
        {SCALES.map((s) => (
          <button key={s} className={`btn ${s === scale ? 'text-gold border-gold/50' : ''}`} onClick={() => { localStorage.setItem('setu.scale', String(s)); set({ scale: s, mode: 'judge' }); onClose(); }}>{s.toLocaleString('en-IN')}</button>
        ))}
      </div>
      <label className="flex items-center gap-3 mb-4 cursor-pointer">
        <input type="checkbox" checked={presenter} onChange={(e) => set({ presenter: e.target.checked })} />
        <span>Presenter mode (hide idle cursor, text +10%)</span>
      </label>
      <button className="btn w-full justify-center" onClick={() => { set({ mode: 'judge' }); setTimeout(() => window.dispatchEvent(new Event('setu:record')), 300); onClose(); }}>
        <Icon name="film" size={18} /> Record film (.webm, 1080p)
      </button>
      <div className="text-[12px] text-mute mt-3 mono">Simulation runs on the {simMode === 'worker' ? 'Web Worker' : 'main thread'}.</div>
    </div>
  );
}
