import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { factNum } from '../../data/facts';
import { Icon } from '../../ui/Icon';
import { ChapterHead, Count, EASE, Rail, Tag, X, rng } from '../kit';
import type { ChapterProps } from './types';

const BLOCKS = factNum('pilot_design', 0); // 8
const AREAS = factNum('pilot_power', 0); // 240 agent areas
const PER = AREAS / BLOCKS; // 30 per block
const [MONTHS, FOLLOW] = [factNum('pilot_timeline', 0), factNum('pilot_timeline', 1)];
const BUDGET = [factNum('pilot_cost', 0), factNum('pilot_cost', 1), factNum('pilot_cost', 2), factNum('pilot_cost', 3), factNum('pilot_cost', 4)];

const GROUPS = [
  { id: 0, name: 'Comparison', short: 'Normal outreach', color: X.grey, desc: 'Business as usual: the outreach banks do today. The yardstick every result is measured against.', rail: 'None' },
  { id: 1, name: 'Setu through BC agents', short: 'Agent route', color: X.gold, desc: 'Coded flags reach the agent\'s existing BC device as a work list. The proposed reward is paid only for meaningful use.', rail: 'AePS' },
  { id: 2, name: 'Setu through SHGs', short: 'SHG route', color: X.teal, desc: 'The same flags reach women-only self-help groups, who offer help at their regular meeting.', rail: 'SHG' },
];
const STAGES = [
  ['Stage 0', 'Prepare', 'Bank data agreement, container set-up, agent training'],
  ['Stage 1', 'Pilot', `${BLOCKS} blocks, ${MONTHS} months`],
  ['Follow-up', 'Measure', `Outcomes tracked to month ${FOLLOW}`],
  ['Stage 2', 'Expand', 'More districts, only if the tests are met'],
  ['Stage 3', 'National', 'All banks, only if Stage 2 holds'],
];

export function Ch08Pilot({ step }: ChapterProps) {
  const [sel, setSel] = useState<number | null>(null);
  const assigned = step >= 1;
  // balanced random assignment within each block (seed 159): 10 areas per group per block
  const groups = useMemo(() => {
    const r = rng(159);
    return Array.from({ length: BLOCKS }, () => {
      const g = Array.from({ length: PER }, (_, i) => i % 3);
      for (let i = g.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [g[i], g[j]] = [g[j], g[i]]; }
      return g;
    });
  }, []);

  return (
    <>
      <ChapterHead ch={8} compact />
      {/* the eight blocks */}
      <div className="absolute" style={{ left: 120, top: 330, width: 960 }}>
        {['Bihar', 'Uttar Pradesh'].map((state, row) => (
          <div key={state} className="mb-5">
            <div className="mono text-[17px] tracking-[0.14em] uppercase mb-2" style={{ color: X.grey }}>{state} · 4 blocks</div>
            <div className="flex gap-4">
              {Array.from({ length: 4 }, (_, k) => {
                const b = row * 4 + k;
                return (
                  <motion.div key={b} className="rounded-2xl p-3" style={{ width: 206, background: 'rgba(14,24,58,0.8)', border: `1px solid ${X.line}` }} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: b * 0.07, duration: 0.5, ease: EASE }}>
                    <div className="mono text-[14px] mb-2" style={{ color: X.grey }}>Block {b + 1}</div>
                    <svg width="180" height="150" aria-label={`Block ${b + 1}: ${PER} agent areas`}>
                      {groups[b].map((g, i) => {
                        const x = (i % 6) * 30 + 15;
                        const y = Math.floor(i / 6) * 30 + 15;
                        const col = assigned ? GROUPS[g].color : X.dim;
                        const dim = sel !== null && assigned && g !== sel;
                        return (
                          <motion.g key={i} animate={{ opacity: dim ? 0.15 : 1 }} transition={{ duration: 0.3 }}>
                            {!assigned || g === 1 ? <motion.rect x={x - 10} y={y - 10} width={20} height={20} rx={4} animate={{ fill: col }} transition={{ delay: assigned ? (b * 30 + i) * 0.004 : 0 }} />
                              : g === 0 ? <rect x={x - 9} y={y - 9} width={18} height={18} rx={4} fill="none" stroke={col} strokeWidth={2.5} />
                              : <circle cx={x} cy={y} r={10} fill={col} />}
                          </motion.g>
                        );
                      })}
                    </svg>
                  </motion.div>
                );
              })}
            </div>
          </div>
        ))}
        <div className="flex gap-6 mt-1 text-[18px]" style={{ color: X.grey }}>
          <span>{AREAS} agent areas, {PER} per block</span>
          {assigned && GROUPS.map((g) => (
            <span key={g.id} className="flex items-center gap-2">
              <svg width="18" height="18" aria-hidden>{g.id === 0 ? <rect x="2" y="2" width="14" height="14" rx="3" fill="none" stroke={g.color} strokeWidth="2.5" /> : g.id === 1 ? <rect x="1" y="1" width="16" height="16" rx="3" fill={g.color} /> : <circle cx="9" cy="9" r="8" fill={g.color} />}</svg>
              {g.short}
            </span>
          ))}
        </div>
      </div>

      {/* right panel, follows the step */}
      <div className="absolute" style={{ left: 1140, top: 330, width: 680 }}>
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: EASE }}>
            {step === 0 && (
              <div>
                <div className="kpi-label">Pilot design</div>
                <ul className="mt-4 space-y-4 text-[26px]">
                  <li><b>{BLOCKS} blocks</b> <span style={{ color: X.grey }}>in Bihar and Uttar Pradesh, 4 per state</span></li>
                  <li><b>3 random groups</b> <span style={{ color: X.grey }}>assigned within every block</span></li>
                  <li><b>{MONTHS} months</b> <span style={{ color: X.grey }}>of pilot, follow-up to month {FOLLOW}</span></li>
                </ul>
                <div className="text-[20px] mt-8" style={{ color: X.grey }}>Randomisation means the only difference between groups is Setu. That is what lets the pilot say no.</div>
              </div>
            )}
            {step === 1 && (
              <div>
                <div className="kpi-label">Select a group</div>
                {GROUPS.map((g) => (
                  <button key={g.id} onClick={() => setSel(sel === g.id ? null : g.id)} className="w-full text-left rounded-2xl p-5 mt-3" style={{ background: sel === g.id ? 'rgba(255,255,255,0.08)' : 'rgba(14,24,58,0.8)', border: `1.5px solid ${sel === g.id ? g.color : X.line}` }} aria-pressed={sel === g.id}>
                    <div className="flex items-center justify-between">
                      <span className="text-[25px] font-bold" style={{ color: g.color === X.grey ? X.paper : g.color }}>{g.name}</span>
                      <Rail name={g.rail} />
                    </div>
                    {sel === g.id && <div className="text-[19px] mt-2 leading-snug" style={{ color: X.grey }}>{g.desc}</div>}
                  </button>
                ))}
              </div>
            )}
            {step === 2 && (
              <div>
                <div className="kpi-label">Roadmap</div>
                <div className="relative mt-5 pl-9">
                  <span className="absolute left-[11px] top-2 bottom-2 w-[2px]" style={{ background: `linear-gradient(${X.gold}, ${X.dim})` }} />
                  {STAGES.map(([n, t, d], i) => (
                    <motion.div key={n} className="relative mb-5" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.15 }}>
                      <span className="absolute -left-9 top-1.5 w-6 h-6 rounded-full" style={{ background: i <= 1 ? X.gold : X.navy, border: `2px solid ${i <= 2 ? X.gold : X.dim}` }} />
                      <div className="text-[24px] font-bold"><span className="mono text-[18px] mr-3" style={{ color: X.gold }}>{n}</span>{t}</div>
                      <div className="text-[19px]" style={{ color: X.grey }}>{d}</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
            {step === 3 && (
              <div>
                <div className="kpi-label">Budget · team estimates</div>
                <div className="text-[84px] font-extrabold leading-none mt-3">₹<Count to={BUDGET[0] / 100} decimals={2} /> <span className="text-[36px]" style={{ color: X.grey }}>crore</span></div>
                {[['Engineering', BUDGET[1]], ['Cloud', BUDGET[2]], ['RCT evaluation', BUDGET[3]], ['Agent rewards', BUDGET[4]]].map(([k, v], i) => (
                  <div key={k} className="mt-5">
                    <div className="flex justify-between text-[22px]"><span>{k}</span><span className="mono font-bold">₹{v} L</span></div>
                    <div className="h-3 rounded-full mt-1.5" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <motion.div className="h-full rounded-full" style={{ background: X.gold }} initial={{ width: 0 }} animate={{ width: `${((v as number) / BUDGET[0]) * 100}%` }} transition={{ delay: 0.2 + i * 0.12, duration: 0.9, ease: EASE }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {step === 4 && <StopRule />}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}

export function StopRule({ compact = false }: { compact?: boolean }) {
  const rules = [
    ['cross', X.orange, 'If meaningful use does not rise against the comparison group, stop.'],
    ['rewind', X.saffron, 'If cause accuracy or payout checks fail, fix and test again.'],
    ['check', X.teal, 'Expand only after the tests are met.'],
  ] as const;
  return (
    <div>
      <Tag tone="orange">Stop rule</Tag>
      {rules.map(([icon, c, t], i) => (
        <motion.div key={t} className={`flex items-start gap-4 ${compact ? 'mt-3 text-[22px]' : 'mt-5 text-[27px]'} font-semibold leading-snug`} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.2 }}>
          <span className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ background: `${c}22`, color: c }}><Icon name={icon} size={22} /></span>
          {t}
        </motion.div>
      ))}
    </div>
  );
}
