import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { factNum } from '../../data/facts';
import { ChapterHead, Count, EASE, FIELD, Marker, Reveal, X } from '../kit';
import type { ChapterProps } from './types';

const TOTAL = factNum('accounts_aug2026'); // 59.04 crore
const UNUSED = factNum('inoperative'); // 15.37 crore
const IN_USE = Math.round((TOTAL - UNUSED) * 100) / 100; // 43.67 crore
const SHARE = Math.round((UNUSED / TOTAL) * 100); // 26
const PER_DOT_LAKH = Math.round(TOTAL); // 59.04 crore / 100 dots = about 59 lakh each

const CELL = 56;
const GX = 120;
const GY = 330;

export function Ch00Gap({ step }: ChapterProps) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const [pin, setPin] = useState<number | null>(null);
  const coloured = step >= 1;
  const focus = pin ?? hover;
  const kind = (i: number) => (!coloured ? 'neutral' : FIELD.idle.has(i) ? 'idle' : 'use');

  return (
    <>
      <ChapterHead ch={0} />
      {/* the field: one marker per about 59 lakh accounts */}
      <svg className="absolute" style={{ left: GX - 20, top: GY - 20 }} width={CELL * 10 + 40} height={CELL * 10 + 40} role="img" aria-label={`100 markers: ${100 - SHARE} in use, ${SHARE} unused for two years`}>
        <g transform="translate(20,20)">
          {Array.from({ length: 100 }, (_, i) => {
            const cx = (i % 10) * CELL + CELL / 2;
            const cy = Math.floor(i / 10) * CELL + CELL / 2;
            const k = kind(i);
            const isSunita = i === FIELD.sunita && step >= 2;
            const hot = focus === i;
            return (
              <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setPin(pin === i ? null : i)} style={{ cursor: 'pointer' }}>
                <rect x={cx - CELL / 2} y={cy - CELL / 2} width={CELL} height={CELL} fill="transparent" />
                <motion.circle
                  cx={cx} cy={cy}
                  initial={reduce ? false : { r: 0, opacity: 0 }}
                  animate={{
                    r: k === 'idle' ? 13 : 16,
                    opacity: coloured && step >= 2 && k === 'use' && !hot ? 0.55 : 1,
                    fill: k === 'use' ? X.teal : k === 'neutral' ? '#3A4566' : 'rgba(255,138,61,0.08)',
                    stroke: k === 'idle' ? X.orange : 'rgba(0,0,0,0)',
                  }}
                  strokeWidth={4.5}
                  transition={{ duration: 0.6, delay: reduce ? 0 : coloured ? (k === 'idle' ? 0.4 + (i % 13) * 0.04 : (i % 17) * 0.015) : (Math.floor(i / 10) + (i % 10)) * 0.03, ease: EASE }}
                />
                {hot && <circle cx={cx} cy={cy} r={24} fill="none" stroke={X.paper} strokeWidth={2} opacity={0.8} />}
                {isSunita && (
                  <>
                    <circle cx={cx} cy={cy} r={24} fill="none" stroke={X.gold} strokeWidth={3} />
                    {!reduce && <motion.circle cx={cx} cy={cy} r={24} fill="none" stroke={X.gold} strokeWidth={2} animate={{ r: [24, 38], opacity: [0.8, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }} />}
                  </>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* one shared readout instead of 100 pop-ups */}
      <div className="absolute mono text-[19px] flex items-center gap-3" style={{ left: GX, top: GY + CELL * 10 + 22, color: X.grey }} aria-live="polite">
        {focus === null ? (
          <span>Hover or select a marker. Each marker is about {PER_DOT_LAKH} lakh accounts.</span>
        ) : (
          <>
            <Marker kind={kind(focus)} />
            <span className="text-paper">Marker {focus + 1}</span>
            <span>·</span>
            <span style={{ color: kind(focus) === 'idle' ? X.orange : kind(focus) === 'use' ? X.teal : X.grey }}>
              {kind(focus) === 'neutral' ? 'an opened account' : kind(focus) === 'idle' ? 'unused for two years' : 'in use'}
            </span>
            <span>· about {PER_DOT_LAKH} lakh accounts</span>
            {focus === FIELD.sunita && step >= 2 && <span style={{ color: X.gold }}>· Sunita is one of them</span>}
          </>
        )}
      </div>

      {/* numbers */}
      <div className="absolute" style={{ left: 940, top: 340, width: 860 }}>
        <div className="kpi-label">Jan Dhan accounts, Aug 2026</div>
        <div className="text-[96px] font-extrabold leading-none mt-2"><Count to={TOTAL} decimals={2} /> <span className="text-[44px]" style={{ color: X.grey }}>crore</span></div>
        <div className="mt-8 grid grid-cols-2 gap-6">
          <Reveal on={coloured} className="rounded-2xl p-6" style={{ background: 'rgba(53,208,186,0.08)', border: `1px solid ${X.teal}44` }}>
            <div className="flex items-center gap-3 mono text-[17px] tracking-[0.1em] uppercase" style={{ color: X.teal }}><Marker kind="use" /> In use</div>
            <div className="text-[64px] font-extrabold leading-none mt-3"><Count to={IN_USE} decimals={2} start={coloured} /> <span className="text-[28px]" style={{ color: X.grey }}>cr</span></div>
            <div className="text-[20px] mt-2" style={{ color: X.grey }}>{100 - SHARE} of 100 markers</div>
          </Reveal>
          <Reveal on={coloured} delay={0.35} className="rounded-2xl p-6" style={{ background: 'rgba(255,138,61,0.08)', border: `1px solid ${X.orange}55` }}>
            <div className="flex items-center gap-3 mono text-[17px] tracking-[0.1em] uppercase" style={{ color: X.orange }}><Marker kind="idle" /> Unused for two years</div>
            <div className="text-[64px] font-extrabold leading-none mt-3"><Count to={UNUSED} decimals={2} start={coloured} /> <span className="text-[28px]" style={{ color: X.grey }}>cr</span></div>
            <div className="text-[20px] mt-2" style={{ color: X.grey }}>{SHARE} of 100 markers · {SHARE}%</div>
          </Reveal>
        </div>
        <Reveal on={coloured} delay={0.6} className="mt-5 text-[19px] leading-snug" style={{ color: X.grey }}>
          The {SHARE}% is the PMJDY account-level measure: no customer-initiated transaction for 24 months. Source: Ministry of Finance, as cited in our deck.
        </Reveal>
        <Reveal on={step >= 2} delay={0.2} className="mt-8 pl-6 border-l-4" style={{ borderColor: X.gold }}>
          <div className="text-[38px] font-bold leading-tight">An account can be opened without becoming meaningfully used.</div>
          <div className="text-[21px] mt-3 flex items-center gap-3" style={{ color: X.goldSoft }}><Marker kind="sunita" /> The ringed marker is Sunita's account. Chapter 01 follows it.</div>
        </Reveal>
      </div>
    </>
  );
}
