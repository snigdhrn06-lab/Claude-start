import { useState } from 'react';
import { useApp } from '../store';
import { HISTORY_MONTHS } from '../config';
import { CAUSES, CAUSE_LABEL } from '../sim/assumptions';
import { TESTS } from '../sim/model';
import { Icon } from '../ui/Icon';
import { CauseChip, Kpi, LightLegend, MiniMap, Seg, fmt, pct, useSim } from './common';

export function Analyst({ world }: { world: 'setu' | 'cf' }) {
  const { data, month, set, focusAccount } = useApp();
  const [q, setQ] = useState('');
  const [band, setBand] = useState<string>('High');
  const [cause, setCause] = useState<number>(-1);
  const [gender, setGender] = useState<string>('');
  const [page, setPage] = useState(0);
  const m = Math.max(HISTORY_MONTHS + 1, month);
  const res = useSim((api) => api.search(q, { band: band || undefined, cause, gender: gender || undefined }, m, page * 40, 40), [q, band, cause, gender, m, page]);
  const tiers = useSim((api) => api.tierResults(), []);
  if (!data) return null;
  const k = Math.max(0, Math.min(41, month - 1));
  const inUse = world === 'setu' ? data.inUseSetu : data.inUseCf;
  const inop = world === 'setu' ? data.inopShareSetu : data.inopShare;
  const st = month > HISTORY_MONTHS ? data.live[month - HISTORY_MONTHS - 1] : null;
  const diff = data.inUseSetu[k] - data.inUseCf[k];

  return (
    <div className="grid grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-5">
      <div className="flex flex-col gap-5 min-w-0">
        <div className="grid grid-cols-4 gap-3">
          <Kpi label="Accounts in use" value={pct(inUse[k])} sub={world === 'setu' ? `${diff >= 0 ? '+' : ''}${(diff * 100).toFixed(1)} pp vs without Setu` : 'without Setu'} tone="gold" />
          <Kpi label="Inoperative" value={pct(inop[k])} sub="no own transaction for 24 months" tone="ember" />
          <Kpi label="Flagged high risk" value={st ? fmt(st.score.counts[2]) : '–'} sub={st ? `this month · threshold ${data.threshold.toFixed(2)}` : 'Setu not live yet'} />
          <Kpi label="Resolved visits" value={st ? fmt(st.visit.success) : '–'} sub={st ? `of ${fmt(st.visit.visits)} visits` : ''} tone="green" />
        </div>
        <div className="panel p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-[20px] font-bold">Demo district · month {month} · {world === 'setu' ? 'with Setu' : 'without Setu'}</div>
            <LightLegend />
          </div>
          <MiniMap data={data} month={month} world={world} height={420} highlight={focusAccount} onPick={(i) => set({ focusAccount: i })} />
          <div className="text-[16px] text-mute mt-2">One dot per synthetic account. Click any dot to open the account.</div>
        </div>
        <div className="panel p-5">
          <div className="flex items-baseline justify-between">
            <div className="text-[20px] font-bold">Model health, five tests</div>
            <div className="text-[16px] text-mute">computed on synthetic data, shows how the five tests work, not a result</div>
          </div>
          <table className="tbl mt-3">
            <thead><tr><th>Tier</th>{TESTS.map((x) => <th key={x.id}>{x.name}<div className="text-[16px] font-normal">{x.rule}</div></th>)}</tr></thead>
            <tbody>
              {(tiers ?? []).map((t) => (
                <tr key={t.tier}>
                  <td className="font-semibold">Tier {t.tier}</td>
                  {TESTS.map((x) => (
                    <td key={x.id} className="mono">
                      <span className={x.pass(t) ? 'text-green' : 'text-ember'}>{x.pass(t) ? '✓' : '✕'}</span> {x.value(t)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel p-5 min-w-0 flex flex-col">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="text-[20px] font-bold mr-auto">Accounts, highest risk first</div>
          <label className="flex items-center gap-2 rounded-xl border hair bg-white/[0.03] px-3 py-1.5">
            <Icon name="search" size={17} className="text-mute" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="SYN id or village" className="bg-transparent outline-none text-[16px] w-48" />
          </label>
        </div>
        <div className="flex gap-3 mt-3 flex-wrap">
          <Seg size="sm" value={band} onChange={(v) => { setBand(v); setPage(0); }} options={[{ v: 'High', label: 'High' }, { v: 'Watch', label: 'Watch' }, { v: 'Low', label: 'Low' }, { v: '', label: 'All' }]} />
          <Seg size="sm" value={gender} onChange={(v) => { setGender(v); setPage(0); }} options={[{ v: '', label: 'Everyone' }, { v: 'W', label: 'Women' }, { v: 'M', label: 'Men' }]} />
          <select value={cause} onChange={(e) => { setCause(Number(e.target.value)); setPage(0); }} className="rounded-xl border hair bg-ink-800 px-3 py-1.5 text-[16px]">
            <option value={-1}>Any likely cause</option>
            {CAUSES.map((c, j) => <option key={c} value={j}>{CAUSE_LABEL[c]}</option>)}
          </select>
        </div>
        <div className="mt-3 overflow-auto max-h-[760px]">
          <table className="tbl">
            <thead><tr><th>Account</th><th>Village</th><th></th><th>Risk</th><th>Likely cause</th><th>Status</th></tr></thead>
            <tbody>
              {(res?.rows ?? []).map((r) => (
                <tr key={r.i} className={`clickable ${focusAccount === r.i ? 'bg-white/5' : ''}`} onClick={() => set({ focusAccount: r.i })}>
                  <td className="mono">{r.masked}{r.i === data.sunita.i ? <span className="ml-2 text-gold text-[16px]">Sunita</span> : null}</td>
                  <td>{r.village}</td>
                  <td className="text-mute">{r.gender === 'W' ? 'W' : 'M'} · {r.age}</td>
                  <td><RiskBar v={r.risk} band={r.band} /></td>
                  <td>{r.predicted >= 0 ? <CauseChip cause={r.predicted} short /> : <span className="text-mute">–</span>}</td>
                  <td className="text-[16px]">{r.inoperative ? <span className="text-mute">Inoperative</span> : r.inUse ? <span className="text-gold">In use</span> : <span className="text-ember">Quiet</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between mt-3 text-[16px] text-mute">
          <span>{res ? `${fmt(res.total)} accounts match` : 'Loading'}</span>
          <div className="flex gap-2">
            <button className="btn" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>Previous</button>
            <button className="btn" disabled={!res || (page + 1) * 40 >= res.total} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RiskBar({ v, band }: { v: number; band: string }) {
  const col = band === 'High' ? '#EF5350' : band === 'Watch' ? '#F6B94A' : '#8B93A7';
  return (
    <span className="inline-flex items-center gap-2">
      <span className="w-16 h-2 rounded bg-white/10 overflow-hidden"><span className="block h-full" style={{ width: `${v * 100}%`, background: col }} /></span>
      <span className="mono text-[16px]">{v.toFixed(2)}</span>
      <span className="text-[16px]" style={{ color: col }}>{band}</span>
    </span>
  );
}
