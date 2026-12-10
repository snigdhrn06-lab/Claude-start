import { ReactNode, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Icon } from '../../ui/Icon';
import { IconName } from '../../ui/iconPaths';
import { Action, ChapterHead, EASE, Illustrative, Marker, X } from '../kit';
import { CHAPTERS } from '../meta';
import type { ChapterProps } from './types';

const EVENTS = CHAPTERS[1].steps.slice(1);
const TONE: ('teal' | 'mute' | 'orange')[] = ['teal', 'mute', 'orange', 'mute', 'orange', 'orange', 'mute', 'orange'];

export function Ch01Sunita({ step, setStep, next }: ChapterProps) {
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    if (!auto) return;
    if (step >= EVENTS.length) { setAuto(false); return; }
    const id = window.setTimeout(() => setStep(step + 1), step === 0 ? 400 : 2300);
    return () => window.clearTimeout(id);
  }, [auto, step, setStep]);

  return (
    <>
      <ChapterHead ch={1} />
      {/* scene */}
      <div className="absolute rounded-[28px] overflow-hidden" style={{ left: 120, top: 330, width: 1060, height: 520, background: 'radial-gradient(700px 400px at 50% 40%, rgba(47,84,235,0.22), rgba(5,10,28,0.6))', border: `1px solid ${X.line}` }}>
        <AnimatePresence mode="wait">
          <motion.div key={step} className="absolute inset-0" initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.5, ease: EASE }}>
            <Scene step={step} />
          </motion.div>
        </AnimatePresence>
        <div className="absolute left-6 top-5"><Illustrative /></div>
      </div>

      {/* timeline */}
      <ol className="absolute" style={{ left: 1250, top: 330, width: 560 }} aria-label="Sunita's journey">
        {EVENTS.map((e, i) => {
          const s = i + 1;
          const on = step >= s;
          const now = step === s;
          const c = TONE[i] === 'teal' ? X.teal : TONE[i] === 'orange' ? X.orange : X.paper;
          return (
            <li key={e} className="relative flex items-center gap-4 h-[58px]">
              {i < EVENTS.length - 1 && <span className="absolute left-[13px] top-[40px] w-[2px] h-[36px]" style={{ background: step > s ? `${c}88` : 'rgba(255,255,255,0.1)' }} />}
              <button onClick={() => setStep(s)} className="flex items-center gap-4 text-left w-full rounded-xl px-1 py-1 hover:bg-white/5" aria-current={now ? 'step' : undefined}>
                <motion.span className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" animate={{ background: on ? c : 'rgba(255,255,255,0.06)', scale: now ? 1.15 : 1 }} style={{ border: `2px solid ${on ? c : 'rgba(255,255,255,0.2)'}` }}>
                  {on && <Icon name={TONE[i] === 'orange' ? 'cross' : 'check'} size={14} className="text-[#0A1024]" stroke={3} />}
                </motion.span>
                <span className="text-[23px] font-semibold" style={{ color: on ? X.paper : X.dim }}>{e}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="absolute flex items-center gap-4" style={{ left: 120, top: 882 }}>
        <Action icon="play" onClick={() => { setStep(step >= EVENTS.length ? 0 : step); setAuto(true); }} disabled={auto}>
          {auto ? 'Playing' : step >= EVENTS.length ? 'Play again' : "Play Sunita's journey"}
        </Action>
        <Action tone="ghost" icon="arrowRight" onClick={next}>{step >= EVENTS.length ? 'Continue' : 'Next moment'}</Action>
        <span className="text-[18px] ml-2 max-w-[520px]" style={{ color: X.grey }}>Setu is not in this story yet. This is what happens today.</span>
      </div>
    </>
  );
}

function Big({ icon, color, label, sub, children }: { icon: IconName; color: string; label: ReactNode; sub: ReactNode; children?: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-16">
      <div className="relative" style={{ color }}>
        <Icon name={icon} size={150} stroke={1.4} />
        {children}
      </div>
      <div className="text-[44px] font-bold mt-6" style={{ color }}>{label}</div>
      <div className="text-[24px] mt-2 max-w-[760px] leading-snug" style={{ color: X.grey }}>{sub}</div>
    </div>
  );
}

function Scene({ step }: { step: number }) {
  const reduce = useReducedMotion();
  switch (step) {
    case 0:
      return (
        <div className="absolute inset-0 flex items-center justify-center gap-14 px-16">
          <div className="w-[230px] h-[230px] rounded-full flex items-center justify-center relative" style={{ background: 'radial-gradient(circle at 40% 35%, #3A57C9, #13204F)', border: `3px solid ${X.gold}` }}>
            <span className="text-[110px] font-extrabold" style={{ color: X.goldSoft }}>S</span>
            <span className="absolute -bottom-2 -right-2 rounded-full p-2" style={{ background: X.navy, border: `2px solid ${X.orange}` }}><Marker kind="idle" size={26} /></span>
          </div>
          <div className="max-w-[560px]">
            <div className="text-[56px] font-extrabold">Sunita</div>
            <div className="text-[26px] mt-2" style={{ color: X.grey }}>A village in rural Uttar Pradesh</div>
            <ul className="mt-6 space-y-3 text-[23px]">
              <li className="flex gap-3"><Icon name="bank" size={26} className="text-teal mt-0.5" /> Has a Jan Dhan account</li>
              <li className="flex gap-3"><Icon name="coin" size={26} className="text-teal mt-0.5" /> Receives a pension into it</li>
              <li className="flex gap-3"><span className="mt-0.5" style={{ color: X.orange }}><Icon name="phoneSlash" size={26} /></span> Has no phone of her own</li>
            </ul>
          </div>
        </div>
      );
    case 1:
      return (
        <Big icon="bank" color={X.teal} label="Pension credited" sub="The government pays her pension into her account. Access worked: the money arrived.">
          {!reduce && (
            <motion.span className="absolute left-1/2 -top-10" initial={{ y: -60, opacity: 0 }} animate={{ y: 30, opacity: [0, 1, 1, 0] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.4 }} style={{ color: X.gold }}>
              <Icon name="coin" size={48} />
            </motion.span>
          )}
        </Big>
      );
    case 2:
      return (
        <div className="absolute inset-0">
          <svg className="absolute inset-0" width="1060" height="520" aria-hidden>
            <motion.path d="M 220 330 C 420 200, 640 420, 840 290" stroke={X.grey} strokeWidth={4} strokeDasharray="4 14" strokeLinecap="round" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease: EASE }} />
          </svg>
          <div className="absolute left-[150px] top-[250px] text-center" style={{ color: X.paper }}><Icon name="camp" size={120} stroke={1.4} /><div className="text-[20px] mt-1" style={{ color: X.grey }}>Home</div></div>
          <div className="absolute left-[770px] top-[200px] text-center" style={{ color: X.paper }}><Icon name="agent" size={140} stroke={1.4} /><div className="text-[20px] mt-1" style={{ color: X.grey }}>Village agent</div></div>
          <div className="absolute left-0 right-0 bottom-12 text-center">
            <div className="text-[44px] font-bold">She visits her agent</div>
            <div className="text-[24px] mt-2" style={{ color: X.grey }}>A business correspondent pays out cash after a fingerprint check (AePS).</div>
          </div>
        </div>
      );
    case 3:
    case 5:
      return (
        <Big icon="fingerprint" color={X.orange} label={step === 3 ? 'Fingerprint fails' : 'It fails again'} sub={step === 3 ? 'Years of manual work can wear fingerprints down. The machine cannot match her.' : 'Two failures. The agent cannot pay out. She goes home without her pension.'}>
          <span className="absolute -right-6 -bottom-2 rounded-full w-16 h-16 flex items-center justify-center" style={{ background: X.orange, color: X.navy }}><Icon name="cross" size={36} stroke={3} /></span>
          {step === 5 && <span className="absolute -left-10 -bottom-2 mono text-[22px] font-bold rounded-full px-3 py-1" style={{ background: 'rgba(255,138,61,0.15)', color: X.orange }}>2 of 2</span>}
        </Big>
      );
    case 4:
      return (
        <Big icon="fingerprint" color={X.paper} label="She tries again" sub="Same finger, a firmer press, a second scan.">
          {!reduce && <motion.span className="absolute left-0 right-0 h-[4px] rounded-full" style={{ background: X.royalSoft, boxShadow: `0 0 20px ${X.royalSoft}` }} initial={{ top: 0 }} animate={{ top: [0, 146, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }} />}
        </Big>
      );
    case 6:
      return (
        <Big icon="lock" color={X.orange} label="The money is there. She cannot reach it." sub="Her pension sits in the account. Without a working way to approve a withdrawal, it is out of reach." />
      );
    case 7:
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="flex gap-4">
            {Array.from({ length: 8 }, (_, i) => (
              <motion.div key={i} className="w-[96px] h-[120px] rounded-2xl flex flex-col items-center justify-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.15 * i, duration: 0.5 }} style={{ background: 'rgba(255,255,255,0.04)', border: `1px dashed ${X.dim}` }}>
                <div className="mono text-[18px]" style={{ color: X.grey }}>Month</div>
                <div className="text-[40px] font-extrabold">{i + 1}</div>
                <div className="mono text-[14px]" style={{ color: X.dim }}>no activity</div>
              </motion.div>
            ))}
          </div>
          <div className="text-[44px] font-bold mt-10">Months pass</div>
          <div className="text-[24px] mt-2 max-w-[820px] text-center" style={{ color: X.grey }}>One more visit, a third failed fingerprint. No customer-initiated transaction since. Pension credits still arrive; they do not count as use.</div>
        </div>
      );
    default:
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-20">
          <div className="w-[860px]">
            <div className="flex justify-between mono text-[18px]" style={{ color: X.grey }}><span>last customer transaction</span><span>24 months · inoperative</span></div>
            <div className="mt-3 h-[22px] rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.07)' }}>
              <motion.div className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${X.grey}, ${X.orange})` }} initial={{ width: '0%' }} animate={{ width: '33%' }} transition={{ duration: 1.4, ease: EASE }} />
            </div>
            <div className="mono text-[18px] mt-2" style={{ color: X.orange }}>8 of 24 months</div>
          </div>
          <div className="text-[44px] font-bold mt-12" style={{ color: X.orange }}>Heading to inactivity</div>
          <div className="text-[24px] mt-2 max-w-[820px] text-center" style={{ color: X.grey }}>Nothing in today's system raises a hand. In 16 more silent months her account joins the 26%.</div>
        </div>
      );
  }
}
