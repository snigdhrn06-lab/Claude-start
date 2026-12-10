import { ReactNode, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { factNum } from '../../data/facts';
import { ChapterHead, Detail, EASE, Field, Reveal, Tag, X } from '../kit';
import type { ChapterProps } from './types';

const OTP = factNum('otp_threshold').toLocaleString('en-IN');

interface Signal { id: string; name: string; viz: (on: boolean) => ReactNode; why: string; sunita: boolean; her: string; points: 'access' | 'other' }
const SIGNALS: Signal[] = [
  { id: 'freq', name: 'Falling transaction frequency', viz: (on) => <Bars on={on} />, why: 'Use rarely stops overnight. A steady slide over months is the earliest and most general warning.', sunita: true, her: 'Her own withdrawals fell to zero after the failed visits.', points: 'other' },
  { id: 'phone', name: 'No phone of her own', viz: (on) => <Phone on={on} />, why: `Withdrawals above ₹${OTP} need an OTP. If the OTP goes to someone else's phone, she cannot act alone.`, sunita: true, her: "The number on her account is a relative's.", points: 'access' },
  { id: 'fp', name: 'Fingerprint failures', viz: (on) => <Prints on={on} />, why: "Failed checks at her own agent's machine are already logged. Repeated failures point to an access problem, not a lack of need.", sunita: true, her: 'Three failed checks at her agent.', points: 'access' },
  { id: 'scheme', name: 'Scheme exit', viz: (on) => <Coins on={on} />, why: 'PFMS shows payments ended. When the reason to visit the account disappears, use often follows.', sunita: false, her: 'Not present: her pension still arrives.', points: 'other' },
  { id: 'moved', name: 'Payments moved', viz: (on) => <Moved on={on} />, why: 'Benefit credits suddenly stop because they now go to another bank. Often the person has moved, not stopped.', sunita: false, her: 'Not present: her benefit is still mapped here.', points: 'other' },
  { id: 'agent', name: 'Home agent inactive', viz: (on) => <AgentLine on={on} />, why: 'If the nearest BC stops working, every account that depended on him can go quiet together.', sunita: false, her: 'Not present: her agent is active.', points: 'other' },
];
const CW = 340;
const CHH = 262;
const card = (i: number) => ({ x: 120 + (i % 3) * (CW + 20), y: 330 + Math.floor(i / 3) * (CHH + 20) });
const MODEL = { x: 1430, y: 470 };

export function Ch04Signals({ step }: ChapterProps) {
  const reduce = useReducedMotion();
  const [sel, setSel] = useState<string | null>(null);
  const s = SIGNALS.find((x) => x.id === sel) ?? null;
  const hers = step >= 1;
  const flowing = step >= 2;

  return (
    <>
      <ChapterHead ch={4} />
      {SIGNALS.map((sg, i) => {
        const p = card(i);
        const dim = hers && !sg.sunita;
        const on = sel === sg.id;
        return (
          <motion.button key={sg.id} onClick={() => setSel(on ? null : sg.id)} className="absolute rounded-[20px] p-5 text-left flex flex-col" style={{ left: p.x, top: p.y, width: CW, height: CHH, background: on ? 'rgba(47,84,235,0.25)' : 'rgba(14,24,58,0.85)', border: `1.5px solid ${on ? X.royalSoft : hers && sg.sunita ? X.gold : X.line}` }} initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: dim ? 0.38 : 1, y: 0 }} transition={{ duration: 0.6, delay: reduce ? 0 : i * 0.12, ease: EASE }} aria-pressed={on}>
            <div className="flex items-start justify-between gap-2">
              <span className="mono text-[16px] font-bold" style={{ color: X.gold }}>0{i + 1}</span>
              {hers && sg.sunita && <Tag tone="gold" className="!text-[13px] !py-0.5">Sunita</Tag>}
            </div>
            <div className="text-[23px] font-bold leading-tight mt-1">{sg.name}</div>
            <div className="flex-1 flex items-end">{sg.viz(!dim)}</div>
          </motion.button>
        );
      })}

      {/* signals flowing into the model */}
      <svg className="absolute inset-0 pointer-events-none" width="1920" height="1080" aria-hidden>
        {flowing && SIGNALS.filter((x) => x.sunita).map((sg) => {
          const i = SIGNALS.indexOf(sg);
          const p = card(i);
          const d = `M ${p.x + CW / 2} ${p.y} C ${p.x + CW / 2} ${p.y - 70}, ${MODEL.x - 160} ${MODEL.y - 190}, ${MODEL.x - 64} ${MODEL.y - 64}`;
          return (
            <g key={sg.id}>
              <motion.path d={d} stroke={X.gold} strokeWidth={2.5} fill="none" opacity={0.6} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: EASE }} />
              {!reduce && (
                <circle r={7} fill={X.goldSoft}>
                  <animateMotion dur="1.8s" repeatCount="indefinite" path={d} begin={`${i * 0.3}s`} />
                </circle>
              )}
            </g>
          );
        })}
      </svg>

      <motion.div className="absolute rounded-full flex flex-col items-center justify-center text-center" style={{ left: MODEL.x - 90, top: MODEL.y - 90, width: 180, height: 180, border: `2px solid ${flowing ? X.gold : X.line}`, background: flowing ? 'radial-gradient(circle, rgba(246,185,74,0.25), rgba(10,20,48,0.95))' : 'rgba(10,20,48,0.9)' }} animate={flowing && !reduce ? { boxShadow: ['0 0 0px rgba(246,185,74,0)', '0 0 60px rgba(246,185,74,0.45)', '0 0 0px rgba(246,185,74,0)'] } : {}} transition={{ duration: 2.2, repeat: Infinity }}>
        <div className="text-[22px] font-bold leading-tight">Risk + cause<br />model</div>
        <div className="mono text-[13px] mt-1" style={{ color: X.grey }}>gradient-boosted tree</div>
      </motion.div>

      <div className="absolute" style={{ left: 1260, top: 600, width: 560 }}>
        {s ? (
          <Detail id={s.id} title={s.name} tone={s.sunita ? 'gold' : 'royal'} onClose={() => setSel(null)}>
            <Field k="Why it matters">{s.why}</Field>
            <Field k="Points towards">{s.points === 'access' ? 'An access failure' : 'Several possible causes; read together with the others'}</Field>
            <Field k="In Sunita's case"><span style={{ color: s.sunita ? X.goldSoft : X.grey }}>{s.her}</span></Field>
          </Detail>
        ) : (
          <Reveal on={step >= 3} className="rounded-[22px] p-6 mono" style={{ background: 'rgba(6,12,32,0.92)', border: `1.5px solid ${X.gold}88` }}>
            <div className="text-[15px] tracking-[0.14em]" style={{ color: X.grey }}>OUTPUT · CODED ACCOUNT SX-7F3A-91</div>
            <Line k="Account risk" v="ELEVATED" c={X.orange} d={0.2} on={step >= 3} />
            <Line k="Likely cause" v="ACCESS FAILURE" c={X.gold} d={0.6} on={step >= 3} />
            <Line k="Confidence" v="DEMONSTRATION VALUE" c={X.royalSoft} d={1} on={step >= 3} />
            <div className="text-[15px] mt-4 font-sans leading-snug" style={{ color: X.grey }}>Demo output, not a model result. Every score in this experience is a demonstration value.</div>
          </Reveal>
        )}
      </div>
    </>
  );
}

function Line({ k, v, c, d, on }: { k: string; v: string; c: string; d: number; on: boolean }) {
  return (
    <motion.div className="flex items-baseline justify-between mt-3 text-[22px]" initial={false} animate={{ opacity: on ? 1 : 0, x: on ? 0 : -10 }} transition={{ delay: on ? d : 0, duration: 0.5 }}>
      <span style={{ color: X.grey }}>{k.toUpperCase()}:</span>
      <span className="font-bold" style={{ color: c }}>{v}</span>
    </motion.div>
  );
}

// ---- six mini visualisations, one per signal ----
const VW = 300;
const VH = 110;
function Bars({ on }: { on: boolean }) {
  const v = [9, 9, 8, 7, 6, 4, 3, 1, 0, 0];
  return (
    <svg width={VW} height={VH} aria-label="Monthly transactions falling to zero">
      {v.map((h, i) => (
        <motion.rect key={i} x={i * 30 + 4} width={20} rx={4} fill={i >= 7 ? X.orange : X.teal} initial={{ height: 0, y: VH }} animate={{ height: on ? Math.max(3, h * 10) : 3, y: VH - (on ? Math.max(3, h * 10) : 3) }} transition={{ delay: i * 0.06, duration: 0.6, ease: EASE }} />
      ))}
    </svg>
  );
}
function Phone({ on }: { on: boolean }) {
  return (
    <svg width={VW} height={VH} aria-label="OTP goes to someone else's phone">
      <rect x="4" y="36" width="100" height="40" rx="10" fill="none" stroke={X.grey} strokeWidth="2" />
      <text x="54" y="62" textAnchor="middle" fill={X.paper} fontSize="16" fontFamily="JetBrains Mono">₹{OTP}+</text>
      <motion.text x="120" y="48" fill={X.gold} fontSize="15" fontFamily="JetBrains Mono" initial={{ x: 112, opacity: 0 }} animate={on ? { x: [112, 190], opacity: [0, 1, 1, 0] } : {}} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.5 }}>OTP</motion.text>
      <path d="M 110 56 L 200 56" stroke={X.gold} strokeWidth="2" strokeDasharray="5 6" />
      <rect x="214" y="18" width="44" height="76" rx="8" fill="none" stroke={X.orange} strokeWidth="2.5" />
      <circle cx="236" cy="84" r="3" fill={X.orange} />
      <text x="236" y="108" textAnchor="middle" fill={X.orange} fontSize="14" fontFamily="JetBrains Mono">not hers</text>
    </svg>
  );
}
function Prints({ on }: { on: boolean }) {
  return (
    <svg width={VW} height={VH} aria-label="Three failed fingerprint checks">
      <line x1="10" y1="56" x2="290" y2="56" stroke={X.line} strokeWidth="2" />
      {[0, 1, 2].map((i) => (
        <motion.g key={i} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: on ? 1 : 0.3, scale: 1 }} transition={{ delay: 0.2 + i * 0.3 }} style={{ transformOrigin: `${50 + i * 100}px 56px` }}>
          <circle cx={50 + i * 100} cy="56" r="30" fill="rgba(255,138,61,0.12)" stroke={X.orange} strokeWidth="2.5" />
          {[8, 15, 22].map((r) => <path key={r} d={`M ${50 + i * 100 - r} 60 A ${r} ${r} 0 0 1 ${50 + i * 100 + r} 60`} stroke={X.orange} strokeWidth="2" fill="none" />)}
          <path d={`M ${70 + i * 100} 30 l 12 12 M ${82 + i * 100} 30 l -12 12`} stroke={X.paper} strokeWidth="3" strokeLinecap="round" />
        </motion.g>
      ))}
    </svg>
  );
}
function Coins({ on }: { on: boolean }) {
  return (
    <svg width={VW} height={VH} aria-label="Scheme payments stop">
      {Array.from({ length: 8 }, (_, i) => (
        <motion.circle key={i} cx={22 + i * 36} cy="50" r="13" fill={i < 5 ? X.gold : 'none'} stroke={i < 5 ? X.gold : X.dim} strokeWidth="2" strokeDasharray={i < 5 ? undefined : '4 4'} initial={{ opacity: 0 }} animate={{ opacity: on ? 1 : 0.4 }} transition={{ delay: i * 0.08 }} />
      ))}
      <text x="214" y="96" textAnchor="middle" fill={X.orange} fontSize="14" fontFamily="JetBrains Mono">payments ended</text>
    </svg>
  );
}
function Moved({ on }: { on: boolean }) {
  return (
    <svg width={VW} height={VH} aria-label="Benefit credits redirected to another bank">
      <text x="10" y="60" fill={X.paper} fontSize="15" fontFamily="JetBrains Mono">DBT</text>
      <path d="M 50 55 L 180 30" stroke={X.dim} strokeWidth="3" strokeDasharray="6 6" />
      <text x="190" y="34" fill={X.grey} fontSize="14" fontFamily="JetBrains Mono">this bank</text>
      <motion.path d="M 50 55 L 180 86" stroke={X.orange} strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: on ? 1 : 0 }} transition={{ duration: 1 }} />
      <text x="190" y="92" fill={X.orange} fontSize="14" fontFamily="JetBrains Mono">other bank</text>
    </svg>
  );
}
function AgentLine({ on }: { on: boolean }) {
  return (
    <svg width={VW} height={VH} aria-label="Agent's transactions drop to zero">
      <motion.path d="M 6 40 L 40 30 L 70 44 L 100 28 L 130 46 L 160 70 L 190 92 L 220 98 L 294 98" stroke={X.teal} strokeWidth="3" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: on ? 1 : 0.3 }} transition={{ duration: 1.2 }} />
      <circle cx="294" cy="98" r="5" fill={X.orange} />
      <text x="292" y="76" textAnchor="end" fill={X.orange} fontSize="14" fontFamily="JetBrains Mono">BC stopped</text>
    </svg>
  );
}
