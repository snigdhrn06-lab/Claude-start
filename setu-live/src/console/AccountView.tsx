import { motion } from 'framer-motion';
import { useApp } from '../store';
import { HISTORY_MONTHS } from '../config';
import { CAUSES, CAUSE_LABEL } from '../sim/assumptions';
import { CAUSE_COLORS } from '../judge/palette';
import { Icon } from '../ui/Icon';
import type { AccountRecord } from '../sim/world';
import { CauseChip, RailBadge, pct, useSim } from './common';
import { RiskBar } from './Analyst';

const LIGHT = ['#F6B94A', '#EF5350', '#5A6275'];
const LIGHT_NAME = ['used', 'quiet', 'inoperative'];

export function AccountView({ i, world, onClose }: { i: number; world: 'setu' | 'cf'; onClose: () => void }) {
  const month = useApp((s) => s.month);
  const a = useSim((api) => api.account(i, Math.max(2, month), world), [i, month, world]);
  return (
    <motion.aside initial={{ x: 640, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 640, opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }} className="absolute top-0 right-0 bottom-0 w-[640px] glass z-30 overflow-auto p-7 pt-20">
      <button className="btn absolute top-5 left-6" onClick={onClose}><Icon name="cross" size={16} /> Close</button>
      {!a ? <div className="text-mute">Loading account</div> : (
        <div className="flex flex-col gap-5">
          <div>
            <div className="kpi-label">Account view · month {a.month}</div>
            <div className="text-[30px] font-extrabold mono mt-1">{a.masked}</div>
            <div className="text-[16px] text-mute">{a.female ? 'Woman' : 'Man'} · {a.age} · {a.occupation} · {a.village} ({a.villageCode}), {a.block} · {a.bank}</div>
            <div className="text-[16px] text-mute">Agent {a.agent} ({a.agentCode}){a.shg ? ` · SHG ${a.shg}` : ''} · {a.ownPhone ? 'has her own phone' : 'no phone of her own'} · schemes: {a.schemes.join(', ') || 'none'}</div>
            <div className="text-[16px] mono text-gold-soft mt-1">coded id this month: {a.coded}</div>
          </div>

          <div className="panel p-4">
            <div className="flex items-center justify-between">
              <div className="text-[18px] font-bold">Risk of going quiet</div>
              <RiskBar v={a.risk} band={a.band} />
            </div>
            <div className="text-[16px] text-mute mt-1">chance of no self-initiated transaction in the next 12 months</div>
            <div className="mt-3 flex flex-col gap-2">
              {a.reasons.map((r) => (
                <div key={r.key} className="flex items-center gap-3">
                  <span className={`mono text-[16px] w-16 text-right ${r.contrib > 0 ? 'text-ember' : 'text-teal'}`}>{r.contrib > 0 ? '+' : ''}{r.contrib.toFixed(2)}</span>
                  <span className="h-2 rounded" style={{ width: Math.min(160, Math.abs(r.contrib) * 120), background: r.contrib > 0 ? '#EF5350' : '#35D0BA' }} />
                  <span className="text-[16px]">{r.label}</span>
                  <span className="text-[16px] text-mute mono ml-auto">{Number.isInteger(r.value) ? r.value : r.value.toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="text-[16px] text-mute mt-2">Reason codes: the three signals that moved this score most (path attribution).</div>
          </div>

          <div className="panel p-4">
            <div className="text-[18px] font-bold mb-2">Likely cause</div>
            {CAUSES.map((c, k) => (
              <div key={c} className="flex items-center gap-3 py-0.5">
                <span className="w-56 text-[16px]" style={{ color: k === a.predicted ? CAUSE_COLORS[k] : undefined }}>{CAUSE_LABEL[c]}</span>
                <span className="flex-1 h-2.5 rounded bg-white/5 overflow-hidden"><span className="block h-full" style={{ width: `${a.causeProba[k] * 100}%`, background: CAUSE_COLORS[k], opacity: k === a.predicted ? 1 : 0.45 }} /></span>
                <span className="mono text-[16px] w-14 text-right">{pct(a.causeProba[k], 0)}</span>
              </div>
            ))}
            <div className="mt-3 flex flex-col gap-2">
              <div className="flex items-center gap-2"><CauseChip cause={a.predicted} /><span className="text-[16px] text-mute">routes to {a.owner === 'none' ? 'no one' : a.owner}</span></div>
              <div className="text-[17px]">{a.fix}</div>
              <RailBadge rail={a.rail} />
            </div>
            <div className="text-[16px] text-mute mt-3">Hidden truth in the simulation: {a.trueCause === 'healthy' ? 'healthy account' : CAUSE_LABEL[a.trueCause as keyof typeof CAUSE_LABEL]}. A real bank would not know this.</div>
          </div>

          <div className="panel p-4">
            <div className="flex items-center justify-between">
              <div className="text-[18px] font-bold">Meaningful use now</div>
              <div className={a.inUseNow ? 'text-gold font-bold' : 'text-mute'}>{a.useCount6} of 6 {a.inUseNow ? '· in use' : '· not in use'}</div>
            </div>
            <div className="text-[16px] text-mute">months with at least one transaction she started and approved herself</div>
            <div className="mt-3 flex gap-[3px]" aria-label="Light state for months 1 to 42">
              {a.lights.map((s, m) => (
                <div key={m} title={`Month ${m + 1}: ${LIGHT_NAME[s]}`} className="flex-1 h-5 rounded-sm" style={{ background: LIGHT[s], opacity: m + 1 > month ? 0.15 : s === 0 ? 0.9 : 0.7, outline: m + 1 === month ? '2px solid #fff' : undefined, outlineOffset: 1 }} />
              ))}
            </div>
            <div className="flex justify-between text-[16px] text-mute mono mt-1"><span>1</span><span>go-live {HISTORY_MONTHS + 1}</span><span>42</span></div>
            {a.visitMonth ? <div className="text-[16px] mt-2">Visited in month {a.visitMonth}{a.reactivatedAt ? `, back in use from month ${a.reactivatedAt}` : ', not yet back in use'}.</div> : null}
          </div>

          <div className="panel p-4">
            <div className="text-[18px] font-bold">Own transactions per month</div>
            <Ribbon a={a.natural} b={a.setu} month={month} world={world} />
            <div className="flex gap-4 text-[16px] text-mute mt-1"><span><span className="text-gold">●</span> with Setu</span><span><span className="text-mute">●</span> natural course (no Setu)</span><span><span className="text-ember">✕</span> failed attempt</span></div>
          </div>
        </div>
      )}
    </motion.aside>
  );
}

function Ribbon({ a, b, month, world }: { a: AccountRecord; b: AccountRecord; month: number; world: 'setu' | 'cf' }) {
  const W = 580, H = 120;
  const x = (m: number) => 6 + (m / 41) * (W - 12);
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="mt-2">
      <line x1={x(HISTORY_MONTHS)} x2={x(HISTORY_MONTHS)} y1={0} y2={H} stroke="#35D0BA" strokeDasharray="4 4" opacity={0.6} />
      {a.self.map((v, m) => <circle key={'n' + m} cx={x(m)} cy={80 - Math.min(5, v) * 9} r={v ? 3 : 0} fill="#8B93A7" opacity={0.5} />)}
      {world === 'setu' && b.self.map((v, m) => (m >= HISTORY_MONTHS ? <circle key={'s' + m} cx={x(m) + 2} cy={80 - Math.min(5, v) * 9} r={v ? 3.5 : 0} fill="#F6B94A" opacity={m + 1 > month ? 0.2 : 1} /> : null))}
      {b.failures.map((v, m) => (v ? <text key={'f' + m} x={x(m)} y={104} fontSize={12} fill="#EF5350" textAnchor="middle">✕</text> : null))}
      <line x1={x(month - 1)} x2={x(month - 1)} y1={0} y2={H} stroke="#fff" opacity={0.4} />
    </svg>
  );
}
