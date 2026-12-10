import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { factNum } from '../../data/facts';
import { BridgeArc, ChapterHead, Count, EASE, FIELD, Marker, Tag, X } from '../kit';
import { StopRule } from './Ch08Pilot';
import type { ChapterProps } from './types';

const FUN = [0, 1, 2, 3].map((i) => factNum('impact_funnel', i)); // 2.26, 1.81, 0.90, 0.18 crore
const [DUP, REACH, START] = [0, 1, 2].map((i) => factNum('impact_shares', i));
const SC = [1, 2, 3, 4].map((i) => ({ kept: factNum('impact_scenarios', i), cost: factNum('impact_scenarios', i + 5) }));
const SC_NAMES = ['Low', 'Mid', 'Mid-high', 'High'];
const STRESS = { kept: factNum('impact_scenarios', 0), cost: factNum('impact_scenarios', 5) };
const [NAT_LO, NAT_HI] = [factNum('national_cost', 0), factNum('national_cost', 1)];
const PILOT = factNum('pilot_cost', 0) / 100;
const [CPA_LO, CPA_HI] = [factNum('cost_per_account', 0), factNum('cost_per_account', 1)];

export function Ch09Payoff({ step }: ChapterProps) {
  const [sc, setSc] = useState(1);
  if (step >= 4) return <Finale />;
  return (
    <>
      <ChapterHead ch={9} />
      <div className="absolute" style={{ left: 120, top: 320, width: 1700 }}>
        <Tag tone="royal">Scenario estimates from the team model · not results</Tag>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} className="absolute" style={{ left: 120, top: 380, width: 1700, height: 520 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, ease: EASE }}>
          {step === 0 && (
            <div className="flex items-center gap-20 h-full">
              <div>
                <div className="kpi-label">Go inoperative each year</div>
                <div className="text-[150px] font-extrabold leading-none mt-2" style={{ color: X.orange }}><Count to={FUN[0]} decimals={2} /></div>
                <div className="text-[40px] font-bold" style={{ color: X.grey }}>crore accounts</div>
              </div>
              <div className="text-[30px] leading-snug max-w-[760px]">
                Every year about {FUN[0]} crore accounts cross into silence. Opening more accounts does not change that number. Keeping them in use does.
                <div className="flex flex-wrap gap-1.5 mt-8" aria-hidden>
                  {Array.from({ length: 100 }, (_, i) => <span key={i}><Marker kind={FIELD.idle.has(i) ? 'idle' : 'use'} size={20} /></span>)}
                </div>
              </div>
            </div>
          )}
          {step === 1 && (
            <div>
              <div className="kpi-label mb-4">The mid case, step by step</div>
              {[
                [FUN[0], 'go inoperative each year', X.orange],
                [FUN[1], `after removing ${DUP}% duplicates`, X.grey],
                [FUN[2], `${REACH}% of them reached`, X.royalSoft],
                [FUN[3], `${START}% of those start using: about ${Math.round(FUN[3] * 100)} lakh kept in use`, X.teal],
              ].map(([v, label, c], i) => (
                <div key={i} className="flex items-center gap-6 mb-5">
                  <div className="w-[170px] text-right text-[42px] font-extrabold mono" style={{ color: c as string }}>{(v as number).toFixed(2)}</div>
                  <div className="flex-1">
                    <motion.div className="h-[58px] rounded-xl flex items-center px-5 text-[22px] font-semibold whitespace-nowrap" style={{ background: `${c}2A`, borderLeft: `6px solid ${c}`, minWidth: 0 }} initial={{ width: 0 }} animate={{ width: `${Math.max(1.5, ((v as number) / FUN[0]) * 100)}%` }} transition={{ delay: i * 0.45, duration: 0.9, ease: EASE }}>
                      {(v as number) / FUN[0] > 0.3 ? (label as string) : ''}
                    </motion.div>
                    {(v as number) / FUN[0] <= 0.3 && <motion.div className="text-[22px] font-semibold mt-1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.45 + 0.6 }} style={{ color: c as string }}>{label as string}</motion.div>}
                  </div>
                </div>
              ))}
              <div className="text-[19px] mt-2" style={{ color: X.grey }}>Crore accounts a year. Team calculation: {FUN[0]} × {(100 - DUP) / 100} × {REACH / 100} × {START / 100} ≈ {FUN[3]} crore.</div>
            </div>
          )}
          {step === 2 && (
            <div className="flex gap-16 h-full">
              <div className="w-[860px]">
                <div className="flex gap-2 mb-6" role="tablist" aria-label="Scenario">
                  {SC_NAMES.map((n, i) => (
                    <button key={n} role="tab" aria-selected={sc === i} onClick={() => setSc(i)} className="rounded-full px-5 py-2 mono text-[18px] font-bold tracking-wide" style={{ background: sc === i ? X.gold : 'rgba(255,255,255,0.05)', color: sc === i ? X.navy : X.paper, border: `1px solid ${sc === i ? X.gold : X.line}` }}>{n}</button>
                  ))}
                </div>
                <svg width="860" height="360" aria-label="Accounts kept in use a year, by scenario">
                  {SC.map((s, i) => {
                    const h = (s.kept / SC[3].kept) * 280;
                    const on = sc === i;
                    return (
                      <g key={i} onClick={() => setSc(i)} style={{ cursor: 'pointer' }}>
                        <motion.rect x={30 + i * 210} width={150} rx={10} fill={on ? X.teal : 'rgba(53,208,186,0.25)'} initial={{ height: 0, y: 320 }} animate={{ height: h, y: 320 - h }} transition={{ duration: 0.8, delay: i * 0.08, ease: EASE }} />
                        <text x={105 + i * 210} y={308 - h} textAnchor="middle" fill={X.paper} fontSize="26" fontWeight="800">{s.kept}</text>
                        <text x={105 + i * 210} y={348} textAnchor="middle" fill={on ? X.gold : X.grey} fontSize="20" fontFamily="JetBrains Mono">{SC_NAMES[i]}</text>
                      </g>
                    );
                  })}
                </svg>
                <div className="text-[17px]" style={{ color: X.grey }}>Lakh accounts kept in use a year. A stress case gives {STRESS.kept} lakh at ₹{STRESS.cost.toLocaleString('en-IN')} each.</div>
              </div>
              <div className="flex-1">
                <div className="kpi-label">{SC_NAMES[sc]} scenario</div>
                <div className="text-[88px] font-extrabold leading-none mt-2" style={{ color: X.teal }}><Count key={`k${sc}`} to={SC[sc].kept} decimals={1} /> <span className="text-[34px]" style={{ color: X.grey }}>lakh / year</span></div>
                <div className="text-[52px] font-extrabold mt-4">₹<Count key={`c${sc}`} to={SC[sc].cost} /> <span className="text-[26px]" style={{ color: X.grey }}>per account kept in use</span></div>
                <div className="grid grid-cols-2 gap-4 mt-8">
                  <Kpi v={`₹${NAT_LO}–${NAT_HI} cr`} k="national cost a year, full scale" />
                  <Kpi v={`₹${PILOT.toFixed(2)} cr`} k="most the pilot can lose" />
                  <Kpi v={`${SC[0].kept}–${SC[3].kept} lakh`} k="kept in use a year, main scenarios" />
                  <Kpi v={`₹${CPA_LO}–${CPA_HI}`} k="per account, main scenarios" />
                </div>
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="flex gap-20 items-center h-full">
              <div className="w-[860px]"><StopRule /></div>
              <div className="text-[52px] font-extrabold leading-tight max-w-[700px]">Setu scales only if the pilot proves it works.</div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

function Kpi({ v, k }: { v: string; k: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: 'rgba(14,24,58,0.8)', border: `1px solid ${X.line}` }}>
      <div className="text-[28px] font-extrabold">{v}</div>
      <div className="text-[16px] mt-1" style={{ color: X.grey }}>{k}</div>
    </div>
  );
}

function Finale() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
      <motion.div className="grid grid-cols-10 gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} aria-label="Sunita's marker is now in use">
        {Array.from({ length: 100 }, (_, i) => {
          const sun = i === FIELD.sunita;
          return (
            <motion.span key={i} className="relative flex" initial={false} animate={sun ? { scale: [1, 1.6, 1.25] } : {}} transition={{ delay: 1.2, duration: 0.8 }}>
              <Marker kind={sun ? 'use' : FIELD.idle.has(i) ? 'idle' : 'use'} size={20} />
              {sun && <span className="absolute -inset-1.5 rounded-full" style={{ border: `2px solid ${X.gold}` }} />}
            </motion.span>
          );
        })}
      </motion.div>
      <motion.div className="text-[44px] font-bold mt-10 max-w-[1300px]" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.9, ease: EASE }}>
        India has solved access. <span style={{ color: X.gold }}>The next step is use.</span>
      </motion.div>
      <motion.div className="flex items-baseline gap-8 mt-10" initial={{ opacity: 0, scale: 0.94, filter: 'blur(10px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ delay: 2.6, duration: 1.2, ease: EASE }}>
        <span className="text-[150px] font-extrabold tracking-[0.12em] leading-none" style={{ color: X.gold }}>SETU</span>
        <span className="deva text-[90px] font-bold leading-none" style={{ color: X.goldSoft }}>सेतु</span>
      </motion.div>
      <svg width="980" height="90" className="mt-2 overflow-visible" aria-hidden>
        <BridgeArc x1={20} x2={960} y={80} lift={36} delay={3} duration={1.8} width={5} pylons />
      </svg>
      <motion.div className="text-[34px] mt-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.8, duration: 1 }} style={{ color: X.paper }}>
        One cause. One right fix. One account at a time.
      </motion.div>
      <motion.div className="mono text-[17px] tracking-[0.14em] mt-10 uppercase" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4.6 }} style={{ color: X.grey }}>
        Team 159 Souls · Christ University · Techfest 2026-27, IIT Bombay
      </motion.div>
    </div>
  );
}
