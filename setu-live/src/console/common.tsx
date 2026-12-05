import { useEffect, useRef, useState, ReactNode } from 'react';
import { getSim } from '../sim/client';
import type { SimApi } from '../sim/api';
import { CAUSES, CAUSE_FIX, CAUSE_LABEL } from '../sim/assumptions';
import { CAUSE_COLORS } from '../judge/palette';
import { CAUSE_ICONS } from '../ui/iconPaths';
import { Icon } from '../ui/Icon';
import type { JudgeData } from '../sim/world';

type Fn<T> = (api: SimApi) => Promise<T> | T;

/** Ask the simulation (worker or main thread) for something; re-asks when deps change. */
export function useSim<T>(fn: Fn<T>, deps: unknown[]): T | null {
  const [v, setV] = useState<T | null>(null);
  const seq = useRef(0);
  useEffect(() => {
    const id = ++seq.current;
    (async () => {
      const { call } = await getSim();
      const r = await fn(call as unknown as SimApi);
      if (id === seq.current) setV(r);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return v;
}

export async function sim(): Promise<SimApi> {
  return (await getSim()).call as unknown as SimApi;
}

export function CauseChip({ cause, short = false }: { cause: number; short?: boolean }) {
  const c = CAUSES[cause];
  if (!c) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[16px] font-semibold whitespace-nowrap" style={{ color: CAUSE_COLORS[cause], background: CAUSE_COLORS[cause] + '1f', border: `1px solid ${CAUSE_COLORS[cause]}55` }}>
      <Icon name={CAUSE_ICONS[cause]} size={16} />
      {short ? CAUSE_LABEL[c].split(' ').slice(0, 2).join(' ') : CAUSE_LABEL[c]}
    </span>
  );
}

/** Every fix shows the existing rail it runs on. */
export function RailBadge({ cause, rail }: { cause?: number; rail?: string }) {
  const r = rail ?? (cause !== undefined ? CAUSE_FIX[CAUSES[cause]].rail : '');
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[16px] mono text-teal border border-teal/40 bg-teal/10 whitespace-nowrap" title="Existing rail this fix runs on">
      <Icon name="atm" size={15} /> {r}
    </span>
  );
}

export function Kpi({ label, value, sub, tone = 'paper' }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'paper' | 'gold' | 'teal' | 'ember' | 'green' }) {
  const col = { paper: 'text-paper', gold: 'text-gold', teal: 'text-teal', ember: 'text-ember', green: 'text-green' }[tone];
  return (
    <div className="panel px-5 py-4 min-w-0">
      <div className="kpi-label truncate">{label}</div>
      <div className={`text-[34px] font-extrabold leading-tight mt-1 ${col}`}>{value}</div>
      {sub ? <div className="text-[16px] text-mute mt-0.5">{sub}</div> : null}
    </div>
  );
}

export function Seg<T extends string | number>({ value, options, onChange, size = 'md' }: { value: T; options: { v: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; size?: 'md' | 'sm' }) {
  return (
    <div className="inline-flex rounded-xl border hair bg-white/[0.03] p-1">
      {options.map((o) => (
        <button key={String(o.v)} title={o.title} onClick={() => onChange(o.v)} className={`rounded-lg ${size === 'sm' ? 'px-2.5 py-1' : 'px-3.5 py-1.5'} text-[16px] font-semibold transition-colors ${o.v === value ? 'bg-white/10 text-paper' : 'text-mute hover:text-paper'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');
export const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;

const LIGHT = ['#F6B94A', '#EF5350', '#5A6275'];
/** Small district map: one dot per account, coloured by its light this month. */
export function MiniMap({ data, month, world, height = 360, highlight, onPick }: { data: JudgeData; month: number; world: 'setu' | 'cf'; height?: number; highlight?: number | null; onPick?: (i: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const W = cv.clientWidth, H = height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#060a17'; ctx.fillRect(0, 0, W, H);
    const s = Math.min(W / 1000, H / 640) * 0.96;
    const ox = (W - 1000 * s) / 2, oy = (H - 640 * s) / 2;
    const d = data.district;
    ctx.strokeStyle = 'rgba(140,160,220,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath();
    d.outline.forEach(([x, y], k) => (k ? ctx.lineTo(ox + x * s, oy + y * s) : ctx.moveTo(ox + x * s, oy + y * s)));
    ctx.closePath(); ctx.stroke();
    const L = world === 'setu' ? data.lightSetu : data.lightCf;
    const m = Math.max(1, Math.min(42, month)) - 1;
    // gold first, then grey, then quiet ember on top so problems stay visible
    for (const st of [0, 2, 1]) {
      ctx.fillStyle = LIGHT[st];
      ctx.globalAlpha = st === 0 ? 0.5 : st === 1 ? 0.95 : 0.55;
      const r = st === 1 ? 1.8 : 1.3;
      for (let i = 0; i < data.n; i++) if (L[i * 42 + m] === st) ctx.fillRect(ox + data.ax[i] * s - r / 2, oy + data.ay[i] * s - r / 2, r, r);
    }
    ctx.globalAlpha = 1;
    if (highlight !== null && highlight !== undefined) {
      const x = ox + data.ax[highlight] * s, y = oy + data.ay[highlight] * s;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke();
    }
  }, [data, month, world, height, highlight]);
  return (
    <canvas
      ref={ref}
      className="w-full rounded-xl block cursor-crosshair"
      style={{ height }}
      onClick={(e) => {
        if (!onPick) return;
        const cv = ref.current!;
        const r = cv.getBoundingClientRect();
        const W = r.width, H = height;
        const s = Math.min(W / 1000, H / 640) * 0.96;
        const ox = (W - 1000 * s) / 2, oy = (H - 640 * s) / 2;
        const px = (e.clientX - r.left - ox) / s, py = (e.clientY - r.top - oy) / s;
        let best = -1, bd = 1e9;
        for (let i = 0; i < data.n; i++) { const dd = (data.ax[i] - px) ** 2 + (data.ay[i] - py) ** 2; if (dd < bd) { bd = dd; best = i; } }
        if (best >= 0 && bd < 100) onPick(best);
      }}
    />
  );
}

export function LightLegend() {
  return (
    <div className="flex gap-4 text-[16px] text-mute">
      <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-gold" />Used in the last 3 months</span>
      <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-ember" />Quiet 4 to 23 months</span>
      <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#5A6275]" />Inoperative, 24 months</span>
    </div>
  );
}
