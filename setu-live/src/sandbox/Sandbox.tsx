import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../store';
import { DEFAULT_BONUS, DEFAULT_CAPACITY, DEFAULT_K, HISTORY_MONTHS } from '../config';
import { ASSUMPTIONS as A } from '../sim/assumptions';
import { powerMde } from '../sim/metrics';
import { POWER_DEFAULTS, factNum } from '../data/facts';
import type { SandboxParams, SandboxResult } from '../sim/api';
import { Icon } from '../ui/Icon';
import { Kpi, Seg, fmt, pct, sim } from '../console/common';

const DEFAULTS = (thr: number): SandboxParams => ({ threshold: Number(thr.toFixed(2)), capacity: DEFAULT_CAPACITY, bonus: DEFAULT_BONUS, shgShare: 1, tier: 1, stage0Share: A.stage0Share.value, k: DEFAULT_K, someoneElse: false });

export function Sandbox() {
  const data = useApp((s) => s.data)!;
  const [p, setP] = useState<SandboxParams>(() => DEFAULTS(data.threshold));
  const [res, setRes] = useState<SandboxResult | null>(null);
  const [base, setBase] = useState<SandboxResult | null>(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const deb = useRef(0);

  const run = (q: SandboxParams, asBase = false) => {
    const id = ++seq.current;
    setBusy(true);
    (async () => {
      const r = await (await sim()).sandbox(q);
      if (id !== seq.current) return;
      setRes(r);
      if (asBase) setBase(r);
      setBusy(false);
    })();
  };
  useEffect(() => { run(p, true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const upd = (patch: Partial<SandboxParams>) => {
    const q = { ...p, ...patch };
    setP(q);
    window.clearTimeout(deb.current);
    deb.current = window.setTimeout(() => run(q), 350);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 overflow-auto px-8 py-6">
      <div className="flex items-baseline gap-4 pr-[340px]">
        <div className="text-[30px] font-extrabold">Sandbox</div>
        <div className="text-[17px] text-mute">Change a policy, rerun all 18 live months on the synthetic district. Every output is simulated.</div>
      </div>
      <div className="grid grid-cols-[420px_minmax(0,1fr)] gap-6 mt-5">
        <div className="panel p-5 flex flex-col gap-5 self-start">
          <Slider label="Risk threshold" hint="flag accounts above this chance of going quiet" v={p.threshold} min={0.1} max={0.9} step={0.01} fmt={(v) => v.toFixed(2)} on={(v) => upd({ threshold: v })} />
          <Slider label="Agent capacity" hint="Setu visits one agent can do a month" v={p.capacity} min={5} max={60} step={1} fmt={(v) => `${v} visits`} on={(v) => upd({ capacity: v })} />
          <Slider label="Bonus per account in use" hint="paid only after 3 of 6 months of her own use" v={p.bonus} min={0} max={200} step={10} fmt={(v) => `₹${v}`} on={(v) => upd({ bonus: v })} />
          <Slider label="SHG share of agent-gone cases" hint="rest go to the nearest working agent" v={p.shgShare} min={0} max={1} step={0.05} fmt={(v) => pct(v, 0)} on={(v) => upd({ shgShare: v })} />
          <div>
            <div className="flex justify-between text-[16px]"><span className="font-semibold">Data tier</span></div>
            <div className="text-[16px] text-mute mb-2">1: bank data only · 2: + NPCI mapper · 3: + scheme exit lists</div>
            <Seg value={p.tier} onChange={(v) => upd({ tier: v })} options={[{ v: 1, label: 'Tier 1' }, { v: 2, label: 'Tier 2' }, { v: 3, label: 'Tier 3' }]} />
          </div>
          <Slider label="Stage 0 size" hint="share of quiet accounts with a recorded reason, to train the cause model" v={p.stage0Share} min={0.02} max={0.2} step={0.01} fmt={(v) => pct(v, 0)} on={(v) => upd({ stage0Share: v })} />
          <Slider label="Privacy k" hint="smallest village × cause cell allowed to leave the bank" v={p.k} min={3} max={30} step={1} fmt={(v) => `k = ${v}`} on={(v) => upd({ k: v })} />
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={p.someoneElse} onChange={(e) => upd({ someoneElse: e.target.checked })} className="mt-1.5 w-4 h-4 accent-[#F6B94A]" />
            <span><span className="text-[16px] font-semibold">"Someone else transacts" module</span><span className="block text-[16px] text-mute">{A.someoneElse.text}. Rebuilds the district, takes longer.</span></span>
          </label>
          <button className="btn" onClick={() => { const d = DEFAULTS(data.threshold); setP(d); run(d); }}><Icon name="rewind" size={16} /> Reset to defaults</button>
        </div>

        <div className="flex flex-col gap-5 min-w-0">
          <div className={`grid grid-cols-4 gap-3 transition-opacity ${busy ? 'opacity-60' : ''}`}>
            <Kpi label="Brought into use" value={res ? fmt(res.broughtIntoUse) : '–'} sub={res ? `${fmt(res.broughtWomen)} women · ${fmt(res.broughtMen)} men, by month 42` : ''} tone="gold" />
            <Kpi label="Cost per account" value={res ? `₹${fmt(res.costPerAccount)}` : '–'} sub="pilot cost share + bonuses" />
            <Kpi label="Women / men ratio" value={res ? res.fairness.toFixed(2) : '–'} sub="gain per woman ÷ gain per man" tone={res && res.fairness >= 0.9 ? 'green' : 'ember'} />
            <Kpi label="Visits" value={res ? fmt(res.visits) : '–'} sub={res ? `${fmt(res.flaggedPerMonth)} flagged a month` : ''} />
          </div>
          <div className={`grid grid-cols-4 gap-3 transition-opacity ${busy ? 'opacity-60' : ''}`}>
            <Kpi label="Recall at threshold" value={res ? pct(res.recall) : '–'} sub="test month, synthetic" />
            <Kpi label="Precision" value={res ? pct(res.precision) : '–'} sub={res ? `F2 ${res.f2.toFixed(2)}` : ''} />
            <Kpi label="Cause accuracy" value={res ? pct(res.causeAcc) : '–'} sub="test set, synthetic" />
            <Kpi label="Held back by privacy" value={res ? fmt(res.suppressedAccounts) : '–'} sub={res ? `${fmt(res.suppressedCells)} cells a month` : ''} />
          </div>
          <div className="panel p-5">
            <div className="flex items-baseline justify-between">
              <div className="text-[20px] font-bold">Accounts in use, months {HISTORY_MONTHS} to 42</div>
              <div className="text-[16px] text-mute">{busy ? 'Running 18 months…' : res ? `ran in ${(res.elapsedMs / 1000).toFixed(1)} s` : ''}</div>
            </div>
            {res ? <Curves r={res} base={base} /> : <div className="h-[300px]" />}
            <div className="flex gap-5 text-[16px] text-mute mt-2"><span><span className="text-gold">━</span> this scenario</span>{base ? <span><span className="text-gold-soft opacity-60">┅</span> default policy</span> : null}<span><span className="text-mute">━</span> without Setu</span></div>
          </div>
          <div className="grid grid-cols-2 gap-5">
            <Power />
            <National />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function Slider({ label, hint, v, min, max, step, fmt: f, on }: { label: string; hint: string; v: number; min: number; max: number; step: number; fmt: (v: number) => string; on: (v: number) => void }) {
  return (
    <label className="block">
      <div className="flex justify-between text-[16px]"><span className="font-semibold">{label}</span><span className="mono text-gold">{f(v)}</span></div>
      <div className="text-[16px] text-mute">{hint}</div>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => on(Number(e.target.value))} className="w-full mt-2 accent-[#F6B94A]" />
    </label>
  );
}

function Curves({ r, base }: { r: SandboxResult; base: SandboxResult | null }) {
  const W = 1000, H = 300, pad = 44;
  const all = [...r.inUseSetu, ...r.inUseCf, ...(base?.inUseSetu ?? [])];
  const lo = Math.floor(Math.min(...all) * 20) / 20, hi = Math.ceil(Math.max(...all) * 20) / 20;
  const x = (k: number) => pad + (k / (r.inUseSetu.length - 1)) * (W - pad - 10);
  const y = (v: number) => 10 + (1 - (v - lo) / (hi - lo || 1)) * (H - 40);
  const path = (a: number[]) => a.map((v, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const ticks = [lo, (lo + hi) / 2, hi];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full mt-3">
      {ticks.map((t) => <g key={t}><line x1={pad} x2={W - 10} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.07)" /><text x={pad - 8} y={y(t) + 5} fontSize={16} fill="#8B93A7" textAnchor="end" fontFamily="JetBrains Mono">{(t * 100).toFixed(0)}%</text></g>)}
      {r.inUseSetu.map((_, k) => (k % 3 === 0 ? <text key={k} x={x(k)} y={H - 6} fontSize={16} fill="#8B93A7" textAnchor="middle" fontFamily="JetBrains Mono">{HISTORY_MONTHS + k}</text> : null))}
      <path d={path(r.inUseCf)} fill="none" stroke="#8B93A7" strokeWidth={2.5} />
      {base ? <path d={path(base.inUseSetu)} fill="none" stroke="#FFE0A0" strokeWidth={2} strokeDasharray="6 6" opacity={0.6} /> : null}
      <path d={path(r.inUseSetu)} fill="none" stroke="#F6B94A" strokeWidth={3.5} />
    </svg>
  );
}

function Power() {
  const [o, setO] = useState({ ...POWER_DEFAULTS });
  const r = useMemo(() => powerMde(o), [o]);
  return (
    <div className="panel p-5">
      <div className="text-[20px] font-bold">Pilot power calculator</div>
      <div className="text-[16px] text-mute">minimum detectable effect, two-sided α = 0.05, power 0.8, cluster design</div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-3 mt-4">
        <Num label="Agent areas" v={o.areas} step={10} on={(v) => setO({ ...o, areas: v })} />
        <Num label="Arms" v={o.arms} step={1} on={(v) => setO({ ...o, arms: Math.max(2, v) })} />
        <Num label="At-risk accounts per area" v={o.m} step={10} on={(v) => setO({ ...o, m: Math.max(1, v) })} />
        <Num label="Baseline rate p" v={o.p} step={0.05} on={(v) => setO({ ...o, p: Math.min(0.95, Math.max(0.05, v)) })} />
        <Num label="ICC" v={o.icc} step={0.01} on={(v) => setO({ ...o, icc: Math.min(0.5, Math.max(0, v)) })} />
      </div>
      <div className="flex items-baseline gap-4 mt-4">
        <div className="text-[44px] font-extrabold text-gold">{(r.mde * 100).toFixed(1)} pp</div>
        <div className="text-[16px] text-mute mono">design effect {r.deff.toFixed(2)} · {Math.round(r.perArm)} areas per arm</div>
      </div>
      <div className="text-[16px] text-mute">Defaults from the team's pilot plan (◆ team assumptions, see Evidence).</div>
    </div>
  );
}

function Num({ label, v, step, on }: { label: string; v: number; step: number; on: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1 text-[16px]">
      <span className="text-mute">{label}</span>
      <input type="number" value={v} step={step} onChange={(e) => on(Number(e.target.value))} className="rounded-lg border hair bg-ink-800 px-3 py-1.5 mono text-[17px] w-full" />
    </label>
  );
}

function National() {
  const [c, setC] = useState<'low' | 'mid' | 'high'>('mid');
  const quiet = factNum('quiet_per_year');
  const mid = factNum('impact_mid', 0);
  // low and high are illustrative team assumptions around the deck's mid case
  const share = { low: mid / 2, mid, high: mid * 1.5 }[c];
  const lakh = quiet * 100 * (share / 100);
  const k = share / mid;
  return (
    <div className="panel p-5">
      <div className="text-[20px] font-bold">National impact, a year</div>
      <div className="text-[16px] text-mute">share of each year's {quiet} crore newly quiet accounts kept in use</div>
      <div className="mt-3"><Seg value={c} onChange={setC} options={[{ v: 'low', label: `Low ${mid / 2}%` }, { v: 'mid', label: `Mid ${mid}%` }, { v: 'high', label: `High ${mid * 1.5}%` }]} /></div>
      <div className="text-[44px] font-extrabold text-gold mt-3">{lakh.toFixed(0)} lakh</div>
      <div className="text-[17px]">accounts kept in use · cost about ₹{Math.round(factNum('national_cost', 0) * k)} to {Math.round(factNum('national_cost', 1) * k)} crore</div>
      <div className="text-[16px] text-mute mt-2">Mid case and its cost are the team's calculation (◆ see Evidence). Low and high are illustrative: half and one and a half times the mid case, with cost scaled in proportion.</div>
    </div>
  );
}
