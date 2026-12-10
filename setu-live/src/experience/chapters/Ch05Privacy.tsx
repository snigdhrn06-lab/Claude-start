import { useState } from 'react';
import { motion } from 'framer-motion';
import { Icon } from '../../ui/Icon';
import { Action, ChapterHead, EASE, Reveal, X } from '../kit';
import type { ChapterProps } from './types';

const RAW = ['Name', 'Account number', 'Aadhaar-linked details', 'Mobile number', 'Address', 'Balance', 'Full transaction history', 'Fingerprint check log'];
export const FLAG: [string, string, string][] = [
  ['Coded ID', 'SX-7F3A-91', 'Lets the bank match the hub\'s follow-up to the right account. The hub cannot reverse it.'],
  ['Village code', 'UP-0417', 'Lets the hub route the case to an agent or SHG nearby. Synthetic code.'],
  ['Likely cause', 'Access failure', 'Decides which fix is offered. No fix is the same for every cause.'],
  ['Risk', 'Elevated', 'Decides who is visited first. A demonstration value here.'],
];
const PRINCIPLES = [
  ['lock', 'Raw bank data never leaves the bank.'],
  ['shield', 'Only a coded flag is shared.'],
  ['check', 'No account is ever frozen automatically.'],
  ['sms', 'Any loan offer needs separate, explicit consent.'],
] as const;

export function Ch05Privacy({ step, setStep }: ChapterProps) {
  const [pick, setPick] = useState<{ name: string; crosses: boolean; why: string } | null>(null);
  const built = step >= 1;
  const crossed = step >= 2;

  return (
    <>
      <ChapterHead ch={5} />
      {/* zones */}
      <div className="absolute rounded-[26px]" style={{ left: 120, top: 330, width: 880, height: 560, background: 'rgba(47,84,235,0.08)', border: `2px solid ${X.royalSoft}55` }}>
        <div className="absolute left-7 top-5 mono text-[19px] tracking-[0.16em] uppercase" style={{ color: X.royalSoft }}>Inside the bank</div>
      </div>
      <div className="absolute rounded-[26px]" style={{ left: 1120, top: 330, width: 700, height: 560, background: 'rgba(246,185,74,0.05)', border: `2px solid ${X.gold}44` }}>
        <div className="absolute left-7 top-5 mono text-[19px] tracking-[0.16em] uppercase" style={{ color: X.gold }}>Outside · Setu hub</div>
      </div>
      {/* the boundary */}
      <div className="absolute flex flex-col items-center" style={{ left: 1036, top: 330, width: 48, height: 560 }}>
        <div className="flex-1 w-[3px]" style={{ background: `repeating-linear-gradient(${X.grey} 0 10px, transparent 10px 20px)` }} />
        <span className="my-2 rounded-full p-2" style={{ background: X.navy, border: `2px solid ${X.grey}`, color: X.paper }}><Icon name="lock" size={22} /></span>
        <div className="flex-1 w-[3px]" style={{ background: `repeating-linear-gradient(${X.grey} 0 10px, transparent 10px 20px)` }} />
      </div>

      {/* raw data: stays inside */}
      <div className="absolute grid grid-cols-2 gap-3" style={{ left: 160, top: 395, width: 800 }}>
        {RAW.map((r, i) => (
          <motion.button key={r} onClick={() => setPick({ name: r, crosses: false, why: 'Stays inside the bank. Setu reads it there and never copies it out.' })} className="rounded-xl px-4 py-2.5 text-left text-[20px] flex items-center gap-3 hover:bg-white/10" style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid ${X.line}` }} animate={{ opacity: built ? 0.55 : 1 }} transition={{ delay: built ? i * 0.04 : 0 }}>
            <span style={{ color: X.royalSoft }}><Icon name="lock" size={18} /></span>{r}
          </motion.button>
        ))}
      </div>

      {!built && (
        <div className="absolute" style={{ left: 160, top: 720 }}>
          <Action icon="search" onClick={() => setStep(1)}>Inspect the data flow</Action>
          <div className="text-[19px] mt-3" style={{ color: X.grey }}>Or select any field to see where it goes.</div>
        </div>
      )}

      {/* the coded flag: built inside, then crosses */}
      <motion.div className="absolute rounded-[20px] p-5 mono" style={{ width: 420, background: 'linear-gradient(180deg, rgba(246,185,74,0.16), rgba(10,18,44,0.95))', border: `2px solid ${X.gold}`, boxShadow: '0 20px 60px -20px rgba(246,185,74,0.5)', zIndex: 4, pointerEvents: built ? 'auto' : 'none' }} initial={false} animate={built ? { opacity: 1, scale: 1, left: crossed ? 1170 : 160, top: crossed ? 395 : 650 } : { opacity: 0, scale: 0.85, left: 160, top: 650 }} transition={{ duration: crossed ? 1.4 : 0.7, ease: EASE }} aria-hidden={!built}>
        <div className="text-[15px] tracking-[0.16em] flex items-center gap-2" style={{ color: X.gold }}><Icon name="shield" size={18} /> CODED FLAG</div>
        {FLAG.map(([k, v, why]) => (
          <button key={k} onClick={() => setPick({ name: k, crosses: true, why })} className="w-full flex justify-between text-[19px] mt-2 rounded-md px-1 hover:bg-white/10">
            <span style={{ color: X.grey }}>{k}</span><span className="font-bold text-paper">{v}</span>
          </button>
        ))}
      </motion.div>

      {/* what was picked */}
      <div className="absolute" style={{ left: 600, top: 660, width: 370 }} aria-live="polite">
        {pick && (
          <motion.div key={pick.name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl p-5" style={{ background: 'rgba(6,12,32,0.92)', border: `1px solid ${pick.crosses ? X.gold : X.royalSoft}66`}}>
            <div className="text-[22px] font-bold">{pick.name}</div>
            <div className="mono text-[15px] tracking-[0.1em] uppercase mt-1" style={{ color: pick.crosses ? X.gold : X.royalSoft }}>{pick.crosses ? 'Crosses, inside the coded flag' : 'Stays inside the bank'}</div>
            <div className="text-[18px] mt-2 leading-snug" style={{ color: X.grey }}>{pick.why}</div>
          </motion.div>
        )}
      </div>

      {/* principles */}
      <div className="absolute" style={{ left: 1160, top: 640, width: 620 }}>
        {PRINCIPLES.map(([icon, t], i) => (
          <Reveal key={t} on={step >= 3} delay={i * 0.18} className="flex items-center gap-4 text-[23px] font-semibold mt-3">
            <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: 'rgba(53,208,186,0.14)', color: X.teal }}><Icon name={icon} size={20} /></span>{t}
          </Reveal>
        ))}
        <Reveal on={step >= 3} delay={0.9} className="text-[16px] mt-4" style={{ color: X.grey }}>A proposed design. It has not been certified or deployed.</Reveal>
      </div>
      <Reveal on={crossed && step < 3} className="absolute text-[22px]" style={{ left: 1170, top: 650, width: 600, color: X.goldSoft }}>
        Four fields cross. Nothing else does.
      </Reveal>
    </>
  );
}
