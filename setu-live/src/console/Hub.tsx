import { useEffect, useRef, useState } from 'react';
import { useApp } from '../store';
import { HISTORY_MONTHS } from '../config';
import { CAUSES, CAUSE_LABEL } from '../sim/assumptions';
import { CAUSE_COLORS } from '../judge/palette';
import type { HubView } from '../sim/api';
import { Kpi, Seg, fmt, pct, useSim } from './common';

export function Hub({ world }: { world: 'setu' | 'cf' }) {
  const { data, month } = useApp();
  const [cause, setCause] = useState(-1);
  const [bank, setBank] = useState(-1);
  const [gender, setGender] = useState(-1);
  const [tab, setTab] = useState<'campaign' | 'segments' | 'chapterV' | 'overdraft'>('campaign');
  const m = Math.max(HISTORY_MONTHS + 1, month);
  const h = useSim((api) => api.hub(m, { cause, bank, gender }), [m, cause, bank, gender]);
  if (!data) return null;
  const totalFlags = h ? h.villages.reduce((s, v) => s + v.total, 0) : 0;
  const supCells = h ? h.villages.reduce((s, v) => s + v.suppressed.filter(Boolean).length, 0) : 0;
  const sc = h ? (world === 'setu' ? h.scorecard : h.scorecardCf) : [];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="text-[16px] text-mute mr-2">The state hub sees coded flags only: village, likely cause and fix. No names, no Aadhaar, no balances.</div>
        <div className="flex-1" />
        <select value={cause} onChange={(e) => setCause(Number(e.target.value))} className="rounded-xl border hair bg-ink-800 px-3 py-1.5 text-[16px]">
          <option value={-1}>All causes</option>
          {CAUSES.map((c, j) => <option key={c} value={j}>{CAUSE_LABEL[c]}</option>)}
        </select>
        <Seg size="sm" value={bank} onChange={setBank} options={[{ v: -1, label: 'All banks' }, { v: 0, label: 'PSB' }, { v: 1, label: 'RRB' }]} />
        <Seg size="sm" value={gender} onChange={setGender} options={[{ v: -1, label: 'Everyone' }, { v: 1, label: 'Women' }, { v: 0, label: 'Men' }]} />
      </div>
      <div className="grid grid-cols-4 gap-3">
        <Kpi label="Coded flags released" value={fmt(totalFlags)} sub={`month ${m}, after the privacy gate`} tone="gold" />
        <Kpi label="Cells held back" value={fmt(supCells)} sub="village × cause cells under k = 10" />
        <Kpi label="Overdraft eligible (II.3(d))" value={h ? fmt(h.overdraftCount) : '–'} sub="6 months of regular own use" tone="teal" />
        <Kpi label="Women in use, district" value={pct((world === 'setu' ? data.inUseWomenSetu : data.inUseWomenCf)[Math.min(41, month - 1)])} sub={world === 'setu' ? 'with Setu' : 'without Setu'} tone="green" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-5">
        <div className="panel p-4">
          <div className="text-[20px] font-bold">Flags by village and likely cause</div>
          <div className="text-[16px] text-mute">circle area = flags · slices = causes · hatched ring = a cell held back because fewer than 10 accounts share it</div>
          {h ? <VillageMap h={h} data={data} /> : <div className="h-[460px]" />}
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
            {CAUSES.map((c, k) => <span key={c} className="inline-flex items-center gap-1.5 text-[16px]"><span className="w-3 h-3 rounded-full" style={{ background: CAUSE_COLORS[k] }} />{CAUSE_LABEL[c]}</span>)}
          </div>
        </div>
        <div className="panel p-4 min-w-0">
          <Seg size="sm" value={tab} onChange={setTab} options={[{ v: 'campaign', label: 'Camp planner' }, { v: 'segments', label: 'NSFI II.2 segments' }, { v: 'chapterV', label: 'Chapter V' }, { v: 'overdraft', label: 'II.3(d) overdraft' }]} />
          <div className="mt-3 overflow-auto max-h-[540px]">
            {h && tab === 'campaign' && (
              <>
                <div className="text-[16px] text-mute mb-2">Top 15 villages for a camp this month, by fixable flags (excludes "doesn't need it").</div>
                <table className="tbl"><thead><tr><th>Village</th><th>Block</th><th>Fixable flags</th><th>of them women</th></tr></thead>
                  <tbody>{h.campaign.map((c) => <tr key={c.code}><td>{c.name} <span className="mono text-mute text-[16px]">{c.code}</span></td><td>{c.block}</td><td className="mono">{fmt(c.flags)}</td><td className="mono">{fmt(c.women)}</td></tr>)}</tbody></table>
              </>
            )}
            {h && tab === 'segments' && (
              <>
                <div className="text-[16px] text-mute mb-2">Segments with the largest share of accounts not in use (segments of 200 or more accounts).</div>
                <table className="tbl"><thead><tr><th>Who</th><th>Accounts</th><th>Not in use</th><th>Share</th></tr></thead>
                  <tbody>{h.segments.map((s, k) => <tr key={k}><td>{s.gender}, {s.age}, {s.occupation}</td><td className="mono">{fmt(s.accounts)}</td><td className="mono">{fmt(s.quiet)}</td><td className="mono">{pct(s.share)}</td></tr>)}</tbody></table>
              </>
            )}
            {h && tab === 'chapterV' && (
              <>
                <div className="text-[16px] text-mute mb-2">Usage by block and gender, the shape of a Chapter V return.</div>
                <table className="tbl"><thead><tr><th>Block</th><th>Gender</th><th>Accounts</th><th>In use</th><th>Inoperative</th><th>In use share</th></tr></thead>
                  <tbody>{h.chapterV.map((c, k) => <tr key={k}><td>{c.block}</td><td>{c.gender}</td><td className="mono">{fmt(c.accounts)}</td><td className="mono">{fmt(c.inUse)}</td><td className="mono">{fmt(c.inoperative)}</td><td className="mono">{pct(c.share)}</td></tr>)}</tbody></table>
              </>
            )}
            {h && tab === 'overdraft' && (
              <>
                <div className="text-[16px] text-mute mb-2">Reactivated accounts with 6 months of regular own use: eligible to be offered the PMJDY overdraft, only with consent. Showing {h.overdraft.length} of {fmt(h.overdraftCount)}.</div>
                <table className="tbl"><thead><tr><th>Account</th><th>Village</th><th>Gender</th><th>Months in use</th></tr></thead>
                  <tbody>{h.overdraft.map((o, k) => <tr key={k}><td className="mono">{o.masked}</td><td>{o.village}</td><td>{o.gender}</td><td className="mono">{o.monthsInUse}</td></tr>)}</tbody></table>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="panel p-4">
        <div className="flex items-baseline justify-between">
          <div className="text-[20px] font-bold">SLBC scorecard · Net Active Account Growth since go-live</div>
          <div className="text-[16px] text-mute">{world === 'setu' ? 'with Setu' : 'without Setu (counterfactual)'} · month {Math.max(HISTORY_MONTHS, month)}</div>
        </div>
        <table className="tbl mt-2">
          <thead><tr><th>Bank</th><th>Block</th><th>Gender</th><th>In use at go-live</th><th>In use now</th><th>Net growth</th>{world === 'setu' ? <th>Without Setu</th> : null}</tr></thead>
          <tbody>
            {sc.map((r, k) => (
              <tr key={k}>
                <td className="mono">{r.bank}</td><td>{data.district.blocks[r.block].name}</td><td className={r.gender === 'Women' ? 'text-gold-soft' : ''}>{r.gender}</td>
                <td className="mono">{fmt(r.base)}</td><td className="mono">{fmt(r.now)}</td>
                <td className={`mono font-bold ${r.naag >= 0 ? 'text-green' : 'text-ember'}`}>{r.naag >= 0 ? '+' : ''}{fmt(r.naag)}</td>
                {world === 'setu' && h ? <td className="mono text-mute">{h.scorecardCf[k].naag >= 0 ? '+' : ''}{fmt(h.scorecardCf[k].naag)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function VillageMap({ h, data }: { h: HubView; data: NonNullable<ReturnType<typeof useApp.getState>['data']> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const H = 460;
  useEffect(() => {
    const cv = ref.current!;
    const W = cv.clientWidth;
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
    const mx = Math.max(1, ...h.villages.map((v) => v.total));
    const pat = ctx.createPattern(hatch(), 'repeat')!;
    for (const v of h.villages) {
      const x = ox + v.x * s, y = oy + v.y * s;
      const r = 3 + Math.sqrt(v.total / mx) * 22;
      let a0 = -Math.PI / 2;
      for (let c = 0; c < 6; c++) {
        if (!v.flags[c]) continue;
        const a1 = a0 + (v.flags[c] / Math.max(1, v.total)) * Math.PI * 2;
        ctx.fillStyle = CAUSE_COLORS[c]; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a0, a1); ctx.closePath(); ctx.fill();
        a0 = a1;
      }
      ctx.globalAlpha = 1;
      if (v.suppressed.some(Boolean)) {
        ctx.strokeStyle = pat; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }, [h, data]);
  return <canvas ref={ref} className="w-full rounded-xl block mt-3" style={{ height: H }} />;
}

function hatch() {
  const c = document.createElement('canvas');
  c.width = c.height = 6;
  const x = c.getContext('2d')!;
  x.strokeStyle = 'rgba(244,239,230,0.75)'; x.lineWidth = 1.5;
  x.beginPath(); x.moveTo(0, 6); x.lineTo(6, 0); x.stroke();
  return c;
}
