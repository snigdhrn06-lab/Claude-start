import { useApp } from '../store';

export function Loading() {
  const p = useApp((s) => s.progress);
  const seed = useApp((s) => s.seed);
  const scale = useApp((s) => s.scale);
  const status = useApp((s) => s.status);
  const error = useApp((s) => s.error);
  const counters = Object.entries(p.counters);
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center" style={{ background: 'radial-gradient(1200px 700px at 50% 45%, #0e1630 0%, #04060D 70%)' }}>
      <div className="absolute top-8 right-10 mono text-[13px] tracking-widest text-gold-soft/80 border border-gold/30 rounded-full px-4 py-1.5">SIMULATION · SYNTHETIC DATA</div>
      <div className="flex items-baseline gap-5 mb-10">
        <span className="deva text-[88px] font-bold text-gold leading-none">सेतु</span>
        <span className="text-[64px] font-extrabold tracking-tight leading-none">Setu Live</span>
      </div>
      <div className="text-[24px] font-medium mb-2">Generating a synthetic district</div>
      <div className="mono text-[18px] text-mute mb-8">{scale.toLocaleString('en-IN')} accounts · seed {seed}</div>
      <div className="w-[640px] h-[6px] rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${Math.round(p.frac * 100)}%`, background: 'linear-gradient(90deg, #35D0BA, #F6B94A)', transition: 'width 200ms' }} />
      </div>
      <div className="mt-4 text-[18px] text-paper/90 h-7">{status === 'error' ? 'Something went wrong: ' + error : p.stage}</div>
      <div className="mt-3 flex gap-8 mono text-[15px] text-mute h-6">
        {counters.map(([k, v]) => <span key={k}><span className="text-paper">{v.toLocaleString('en-IN')}</span> {k}</span>)}
      </div>
      <div className="absolute bottom-10 text-[15px] text-mute">Runs fully offline. Every number comes from this simulation or a sourced fact.</div>
    </div>
  );
}
