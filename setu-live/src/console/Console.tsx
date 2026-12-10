import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp, Role } from '../store';
import { Icon } from '../ui/Icon';
import type { IconName } from '../ui/iconPaths';
import { HISTORY_MONTHS } from '../config';
import type { MonthStats } from '../sim/pipeline';
import { Seg, fmt } from './common';
import { Analyst } from './Analyst';
import { Hub } from './Hub';
import { AgentPhone } from './AgentPhone';
import { SunitaView } from './SunitaView';
import { AccountView } from './AccountView';
import { ExportPanel } from './ExportPanel';

interface StageDef { key: string; label: string; icon: IconName; where: 'bank' | 'boundary' | 'field' | 'hub'; value: (s: MonthStats) => string }
export const STAGES: StageDef[] = [
  { key: 'extract', label: 'Extract', icon: 'bank', where: 'bank', value: (s) => `${fmt(s.extract.rows)} accounts, data to month ${s.extract.dataThrough}` },
  { key: 'featurize', label: 'Featurize', icon: 'sliders', where: 'bank', value: () => '31 signals per account' },
  { key: 'score', label: 'Score', icon: 'chapters', where: 'bank', value: (s) => `${fmt(s.score.counts[2])} high risk, ${fmt(s.score.counts[1])} watch` },
  { key: 'explain', label: 'Explain', icon: 'search', where: 'bank', value: (s) => `likely cause for ${fmt(s.explain.byCause.reduce((a, b) => a + b, 0))}` },
  { key: 'privacy', label: 'Privacy gate', icon: 'shield', where: 'bank', value: (s) => `${fmt(s.privacy.suppressedCells)} small cells held back` },
  { key: 'cross', label: 'Cross boundary', icon: 'wall', where: 'boundary', value: (s) => `${fmt(s.cross.flags)} coded flags, ${(s.cross.bytes / 1024).toFixed(0)} KB` },
  { key: 'route', label: 'Route', icon: 'map', where: 'hub', value: (s) => `agent ${fmt(s.route.byOwner.agent)} · SHG ${fmt(s.route.byOwner.shg)} · branch ${fmt(s.route.byOwner.branch)}` },
  { key: 'visit', label: 'Visit', icon: 'agent', where: 'field', value: (s) => `${fmt(s.visit.visits)} visits, ${fmt(s.visit.success)} resolved` },
  { key: 'measure', label: 'Measure', icon: 'check', where: 'bank', value: (s) => `${fmt(s.measure.inUse)} in use (3 of 6)` },
  { key: 'pay', label: 'Pay', icon: 'coin', where: 'bank', value: (s) => `${fmt(s.pay.released)} × ₹100 released, ${fmt(s.pay.held)} held` },
  { key: 'scorecard', label: 'Scorecard', icon: 'book', where: 'hub', value: () => 'NAAG by bank, block, gender' },
  { key: 'retrain', label: 'Retrain', icon: 'rewind', where: 'bank', value: (s) => `${fmt(s.retrain.labels)} visit labels, cause acc. ${(s.retrain.causeAcc * 100).toFixed(1)}%` },
];
const WHERE_COL = { bank: 'text-teal', boundary: 'text-gold', field: 'text-green', hub: 'text-gold' };

const ROLE_NOTE: Record<Role, string> = {
  analyst: 'Inside the bank: full account detail, never leaves the bank.',
  hub: 'State hub: coded flags only, after the privacy gate.',
  agent: 'The field: one screen inside the existing BC app.',
  sunita: 'The account holder: no app, nothing new to install.',
};

const ROLES: { v: Role; label: string; icon: IconName }[] = [
  { v: 'analyst', label: 'Bank analyst', icon: 'bank' },
  { v: 'hub', label: 'State hub · SLBC', icon: 'map' },
  { v: 'agent', label: 'Agent work list', icon: 'agent' },
  { v: 'sunita', label: 'Sunita', icon: 'sms' },
];

export function Console() {
  const { data, month, role, set, expReturn, focusAccount } = useApp();
  const [world, setWorld] = useState<'setu' | 'cf'>('setu');
  const [running, setRunning] = useState(-1);
  const [showExport, setShowExport] = useState(false);
  const timer = useRef<number[]>([]);
  const live = month > HISTORY_MONTHS;
  const stats = live && data ? data.live[month - HISTORY_MONTHS - 1] : null;

  const run = () => {
    if (!data || running >= 0) return;
    const next = month < HISTORY_MONTHS + 1 ? HISTORY_MONTHS + 1 : month >= 42 ? 42 : month + 1;
    set({ month: next });
    const st = data.live[next - HISTORY_MONTHS - 1];
    // replay each stage, pacing by its share of the real compute time (min 140 ms each)
    const tot = st.timings.slice(0, 12).reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    timer.current.forEach(clearTimeout);
    timer.current = STAGES.map((_, k) => {
      const dt = Math.max(140, ((st.timings[k] ?? tot / 12) / tot) * 2600);
      const at = acc;
      acc += dt;
      return window.setTimeout(() => setRunning(k), at);
    });
    timer.current.push(window.setTimeout(() => setRunning(-1), acc + 300));
  };
  useEffect(() => () => timer.current.forEach(clearTimeout), []);

  // keyboard: arrows step the month, R runs
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') set({ month: Math.min(42, month + 1) });
      if (e.key === 'ArrowLeft') set({ month: Math.max(1, month - 1) });
      if (e.key === 'r' || e.key === 'R') run();
      if (e.key === 'Escape') set({ focusAccount: null });
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const monthLabel = useMemo(() => (live ? `Setu live for ${month - HISTORY_MONTHS} month${month - HISTORY_MONTHS > 1 ? 's' : ''}` : `history, ${HISTORY_MONTHS - month + 1} months before go-live`), [month, live]);
  if (!data) return null;

  return (
    <motion.div initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }} className="absolute inset-0 flex flex-col overflow-hidden">
      {/* top bar */}
      <header className="flex items-center gap-4 px-8 pt-6 pb-3 pr-[360px]">
        {expReturn ? (
          <button className="btn btn-gold" onClick={() => set({ mode: 'experience', expReturn: false })}><Icon name="back" size={18} /> Back to the experience</button>
        ) : null}
        <div className="flex items-center gap-2">
          <button className="btn px-2.5" aria-label="Previous month" onClick={() => set({ month: Math.max(1, month - 1) })}><Icon name="prev" size={18} /></button>
          <div className="panel px-4 py-1.5 min-w-[250px] text-center">
            <div className="text-[22px] font-bold leading-tight">Month {month}</div>
            <div className="text-[16px] text-mute leading-tight">{monthLabel}</div>
          </div>
          <button className="btn px-2.5" aria-label="Next month" onClick={() => set({ month: Math.min(42, month + 1) })}><Icon name="next" size={18} /></button>
        </div>
        <button className="btn btn-gold" onClick={run} disabled={running >= 0} title="Replays the 12 stages for the next month (R)">
          <Icon name="play" size={18} /> {running >= 0 ? `Running: ${STAGES[running].label}` : month >= 42 ? 'Replay month 42' : 'Run month'}
        </button>
        <Seg value={world} onChange={setWorld} options={[{ v: 'setu', label: 'With Setu' }, { v: 'cf', label: 'Without Setu', title: 'Counterfactual: same district, same seed, Setu switched off' }]} />
        <button className="btn btn-teal" onClick={() => setShowExport(true)}><Icon name="shield" size={17} /> Export coded flags</button>
      </header>
      <div className="px-8 pb-3 flex items-center gap-4">
        <Seg value={role} onChange={(r) => set({ role: r })} options={ROLES.map((r) => ({ v: r.v, label: <span className="inline-flex items-center gap-2"><Icon name={r.icon} size={17} />{r.label}</span> }))} />
        <div className="text-[16px] text-mute">{ROLE_NOTE[role]}</div>
      </div>

      {/* 12-stage rail */}
      <div className="px-8 pb-4">
        <div className="grid grid-cols-12 gap-1.5">
          {STAGES.map((s, k) => {
            const on = running === k, done = running > k || (running < 0 && live);
            return (
              <div key={s.key} title={stats ? s.value(stats) : 'Setu is not live yet in this month'} className={`relative rounded-xl border px-2.5 py-2 transition-all duration-200 ${on ? 'border-gold bg-gold/15 scale-[1.04]' : done ? 'hair bg-white/[0.035]' : 'hair bg-transparent opacity-50'}`}>
                <div className={`flex items-center gap-1.5 text-[16px] font-semibold ${on ? 'text-gold' : WHERE_COL[s.where]}`}>
                  <Icon name={s.icon} size={16} /> <span className="truncate">{k + 1}. {s.label}</span>
                </div>
                <div className="text-[16px] text-mute leading-snug mt-0.5 line-clamp-3 min-h-[66px]">{stats ? s.value(stats) : '–'}</div>
                {on ? <motion.div layoutId="stage-glow" className="absolute inset-0 rounded-xl" style={{ boxShadow: '0 0 30px rgba(246,185,74,0.35)' }} /> : null}
              </div>
            );
          })}
        </div>
        <div className="flex gap-5 mt-2 text-[16px] text-mute">
          <span><span className="text-teal">■</span> inside the bank</span>
          <span><span className="text-gold">■</span> crosses to the state hub as coded flags only</span>
          <span><span className="text-green">■</span> in the field, on existing rails</span>
          <span className="ml-auto">Results are computed once at load for every month; Run month replays the stages.</span>
        </div>
      </div>

      {/* role view */}
      <div className="flex-1 min-h-0 px-8 pb-6 overflow-auto">
        <AnimatePresence mode="wait">
          <motion.div key={role} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {role === 'analyst' && <Analyst world={world} />}
            {role === 'hub' && <Hub world={world} />}
            {role === 'agent' && <AgentPhone />}
            {role === 'sunita' && <SunitaView world={world} />}
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>{focusAccount !== null && role !== 'sunita' ? <AccountView key="acct" i={focusAccount} world={world} onClose={() => set({ focusAccount: null })} /> : null}</AnimatePresence>
      <AnimatePresence>{showExport ? <ExportPanel key="exp" month={Math.max(HISTORY_MONTHS + 1, month)} onClose={() => setShowExport(false)} /> : null}</AnimatePresence>
    </motion.div>
  );
}
