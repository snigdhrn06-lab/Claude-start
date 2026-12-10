import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Icon } from '../../ui/Icon';
import { IconName } from '../../ui/iconPaths';
import { ChapterHead, Detail, EASE, Field, Reveal, Tag, X } from '../kit';
import type { ChapterProps } from './types';

interface Stage { id: string; name: string; icon: IconName; enters: string; happens: string; out: string; runs: string }
const STAGES: Stage[] = [
  { id: 'data', name: 'Bank data', icon: 'bank', enters: "The bank's own records: use flags, benefit-transfer (DBT) credit tags, agent authentication failures.", happens: 'A monthly extract is taken. Nothing is collected that the bank does not already hold.', out: 'One monthly extract.', runs: "Inside the bank's own systems." },
  { id: 'feat', name: 'Feature builder', icon: 'sliders', enters: 'The monthly extract.', happens: 'Turns each account\'s history into signals: falling activity, failed checks, credits that stop.', out: 'One row of signals per account.', runs: 'An RBIH-built container inside the bank (proposed). Runs monthly.' },
  { id: 'model', name: 'Risk + cause model', icon: 'search', enters: 'One row of signals per account.', happens: 'A gradient-boosted tree estimates the risk of 12 months of silence, and the likely cause.', out: 'A risk band and a likely cause for each account.', runs: 'The same container, inside the bank.' },
  { id: 'flag', name: 'Coded flag', icon: 'shield', enters: 'Risk band and likely cause.', happens: 'The account number is replaced by a coded ID. Only four fields are kept.', out: 'Coded ID, village code, likely cause, risk band.', runs: 'Inside the bank, before anything leaves.' },
  { id: 'hub', name: 'Setu hub', icon: 'map', enters: 'Coded flags only.', happens: 'Matches each flag to a fix and routes it to an agent, an SHG or a branch.', out: 'Work lists, inside the agent\'s existing BC device or app.', runs: 'The Setu hub (proposed).' },
];
const SX = 190;
const GAP = 330;
const SY = 470;

export function Ch03Engine({ step }: ChapterProps) {
  const reduce = useReducedMotion();
  const [sel, setSel] = useState<string | null>(null);
  const s = STAGES.find((x) => x.id === sel) ?? null;
  const tiersOn = step >= 2;
  const tier1Only = step >= 3;
  const lineD = `M ${SX + 60} ${SY} L ${SX + GAP * 4 + 60} ${SY}`;

  return (
    <>
      <ChapterHead ch={3} />
      {/* Tier 1 boundary: the bank */}
      <motion.div className="absolute rounded-[28px]" style={{ left: SX - 70, top: SY - 130, width: GAP * 3 + 260, height: 300, border: `2px solid ${X.royalSoft}66`, background: 'rgba(47,84,235,0.07)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
        <div className="absolute left-6 -top-4 px-3 mono text-[17px] tracking-[0.14em] uppercase" style={{ background: X.navy, color: X.royalSoft }}>Tier 1 · inside the bank</div>
      </motion.div>

      <svg className="absolute inset-0 pointer-events-none" width="1920" height="1080" aria-hidden>
        <motion.path d={lineD} stroke={X.gold} strokeWidth={4} fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, ease: EASE }} />
        {step >= 1 && !reduce && Array.from({ length: 4 }, (_, i) => (
          <circle key={i} r={9} fill={X.goldSoft} style={{ filter: `drop-shadow(0 0 8px ${X.gold})` }}>
            <animateMotion dur="4s" begin={`${i}s`} repeatCount="indefinite" path={lineD} />
          </circle>
        ))}
        {/* optional tiers connect to the model, checking flagged accounts only */}
        {tiersOn && [0, 1].map((k) => (
          <motion.path key={k} d={`M ${SX + GAP * 2 + 60} ${SY + 130} C ${SX + GAP * 2 + 60} ${SY + 210}, ${SX + GAP * (2 + k * 1.6) + 100} ${SY + 210}, ${SX + GAP * (2 + k * 1.6) + 140} ${SY + 270}`} stroke={X.grey} strokeWidth={2.5} strokeDasharray="8 10" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1, opacity: tier1Only ? 0.25 : 0.9 }} transition={{ duration: 1, delay: 0.3 + k * 0.3 }} />
        ))}
      </svg>

      {STAGES.map((st, i) => {
        const on = sel === st.id;
        return (
          <motion.button key={st.id} onClick={() => setSel(on ? null : st.id)} className="absolute flex flex-col items-center text-center group" style={{ left: SX + GAP * i - 60, top: SY - 60, width: 240 }} initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.3 + i * 0.3, duration: 0.6, ease: EASE }} aria-pressed={on}>
            <span className="w-[120px] h-[120px] rounded-[30px] flex items-center justify-center transition-colors" style={{ background: on ? X.gold : i === 3 ? 'rgba(246,185,74,0.14)' : 'rgba(16,28,66,0.95)', border: `2px solid ${on || i === 3 ? X.gold : X.line}`, color: on ? X.navy : i === 3 ? X.gold : X.paper }}>
              <Icon name={st.icon} size={54} stroke={1.6} />
            </span>
            <span className="mt-4 text-[25px] font-bold leading-tight">{st.name}</span>
            <span className="mono text-[14px] tracking-[0.12em] uppercase mt-1 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: X.grey }}>Select</span>
          </motion.button>
        );
      })}

      {/* optional tiers */}
      {[{ t: 'Tier 2 · NPCI mapper', d: 'Optional. Checks flagged accounts only: has the benefit been moved to another bank?', x: SX + GAP * 2 - 20 }, { t: 'Tier 3 · PFMS', d: 'Optional, subject to conditions. Has a scheme stopped paying this person?', x: SX + GAP * 3.6 + 20 }].map((tier, k) => (
        <motion.div key={tier.t} className="absolute rounded-2xl p-5" style={{ left: tier.x, top: SY + 270, width: 400, border: `2px dashed ${X.grey}88`, background: 'rgba(10,20,48,0.8)' }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: tiersOn ? (tier1Only ? 0.35 : 1) : 0, y: tiersOn ? 0 : 20 }} transition={{ duration: 0.6, delay: tiersOn ? 0.4 + k * 0.3 : 0 }} aria-hidden={!tiersOn}>
          <div className="mono text-[17px] tracking-[0.1em] uppercase" style={{ color: X.paper }}>{tier.t}</div>
          <div className="text-[19px] mt-2 leading-snug" style={{ color: X.grey }}>{tier.d}</div>
        </motion.div>
      ))}

      <div className="absolute" style={{ left: 120, top: 262 }}>
        <Reveal on={step >= 1} className="flex items-center gap-3">
          <Tag tone="gold">Once a month</Tag>
          <span className="text-[20px]" style={{ color: X.grey }}>Packets show the monthly run. Select any stage for what goes in and out.</span>
        </Reveal>
      </div>

      <Reveal on={tier1Only} className="absolute rounded-2xl p-6" style={{ left: 120, top: SY + 270, width: 420, background: 'rgba(246,185,74,0.1)', border: `1.5px solid ${X.gold}88` }}>
        <div className="text-[30px] font-bold leading-tight" style={{ color: X.goldSoft }}>Setu can start with Tier 1 alone.</div>
        <div className="text-[19px] mt-2" style={{ color: X.grey }}>No new connection is needed on day one. No connection to NPCI, PFMS or RBIH is live today.</div>
      </Reveal>

      <div className="absolute" style={{ left: 580, top: 650, width: 1220, zIndex: 5 }}>
        {s && (
          <Detail id={s.id} title={s.name} icon={s.icon} onClose={() => setSel(null)}>
            <div className="grid grid-cols-2 gap-x-10">
              <Field k="What enters">{s.enters}</Field>
              <Field k="What happens">{s.happens}</Field>
              <Field k="What comes out">{s.out}</Field>
              <Field k="Where it runs">{s.runs}</Field>
            </div>
          </Detail>
        )}
      </div>
    </>
  );
}
