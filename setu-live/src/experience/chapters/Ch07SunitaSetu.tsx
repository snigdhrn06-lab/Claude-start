import { AnimatePresence, motion } from 'framer-motion';
import { factNum } from '../../data/facts';
import { Icon } from '../../ui/Icon';
import { useApp } from '../../store';
import { ChapterHead, EASE, Illustrative, Marker, Rail, Tag, X } from '../kit';
import { CHAPTERS } from '../meta';
import { FLAG } from './Ch05Privacy';
import type { ChapterProps } from './types';

const REWARD = factNum('agent_reward');
const [MU_N, MU_OF] = [factNum('meaningful_use', 0), factNum('meaningful_use', 1)];
const STEPS = CHAPTERS[7].steps;
const SUB = ['Eight months silent, three fingerprint failures', 'Access failure', 'An agent visit, a different way to approve', 'Pension drawn, a no-amount SMS', `Uses her account in 4 of ${MU_OF} months`, 'The definition of meaningful use'];

export function Ch07SunitaSetu({ step, setStep }: ChapterProps) {
  const set = useApp((s) => s.set);
  return (
    <>
      <ChapterHead ch={7} />
      <ol className="absolute" style={{ left: 120, top: 340, width: 390 }} aria-label="Steps">
        {STEPS.map((s, i) => {
          const on = step >= i;
          const now = step === i;
          return (
            <li key={s}>
              <button onClick={() => setStep(i)} className="flex items-start gap-4 w-full text-left rounded-2xl px-3 py-2.5 hover:bg-white/5" aria-current={now ? 'step' : undefined}>
                <motion.span className="mono text-[17px] font-bold w-9 h-9 rounded-full flex items-center justify-center shrink-0" animate={{ background: now ? X.gold : on ? 'rgba(53,208,186,0.2)' : 'rgba(255,255,255,0.05)', color: now ? X.navy : on ? X.teal : X.dim }}>{i + 1}</motion.span>
                <span>
                  <span className="block mono text-[19px] font-bold tracking-[0.14em] uppercase" style={{ color: now ? X.gold : on ? X.paper : X.dim }}>{s}</span>
                  <span className="block text-[17px] leading-snug" style={{ color: on ? X.grey : X.dim }}>{SUB[i]}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="absolute rounded-[28px] overflow-hidden" style={{ left: 540, top: 330, width: 1280, height: 560, background: 'radial-gradient(800px 420px at 50% 40%, rgba(47,84,235,0.18), rgba(5,10,28,0.65))', border: `1px solid ${X.line}` }}>
        <div className="absolute left-6 top-5 z-10"><Illustrative text="ILLUSTRATIVE · the same Sunita · proposed workflow" /></div>
        <AnimatePresence mode="wait">
          <motion.div key={step} className="absolute inset-0 pt-20 px-14 pb-10" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.5, ease: EASE }}>
            {step === 0 && (
              <div className="flex items-center gap-14 h-full">
                <div className="rounded-[20px] p-6 mono w-[460px]" style={{ background: 'linear-gradient(180deg, rgba(246,185,74,0.16), rgba(10,18,44,0.95))', border: `2px solid ${X.gold}` }}>
                  <div className="text-[15px] tracking-[0.16em] flex items-center gap-2" style={{ color: X.gold }}><Icon name="shield" size={18} /> CODED FLAG · MONTHLY RUN</div>
                  {FLAG.map(([k, v]) => <div key={k} className="flex justify-between text-[21px] mt-3"><span style={{ color: X.grey }}>{k}</span><span className="font-bold">{v}</span></div>)}
                </div>
                <div>
                  <div className="text-[46px] font-extrabold leading-tight">Flagged at month 8,<br />not month 24.</div>
                  <div className="text-[24px] mt-4" style={{ color: X.grey }}>Eight months with no customer-initiated transaction. Three fingerprint failures at her agent. Sixteen months before the account would turn inoperative.</div>
                </div>
              </div>
            )}
            {step === 1 && (
              <div className="flex flex-col justify-center h-full">
                <div className="mono text-[20px] tracking-[0.14em]" style={{ color: X.grey }}>LIKELY CAUSE</div>
                <div className="text-[84px] font-extrabold leading-none mt-2" style={{ color: X.gold }}>Access failure</div>
                <div className="flex gap-4 mt-8">
                  <Tag tone="orange">Fingerprint failures × 3</Tag><Tag tone="orange">OTP goes to a relative's phone</Tag><Tag tone="mute">Pension still arriving</Tag>
                </div>
                <div className="text-[24px] mt-8 max-w-[960px]" style={{ color: X.grey }}>Not "she does not need the account". The money keeps arriving; she cannot take it out. So the fix is a way to approve, not a reminder to use.</div>
              </div>
            )}
            {step === 2 && (
              <div className="flex items-center gap-14 h-full">
                <div className="w-[380px] h-[420px] rounded-[36px] p-4 shrink-0" style={{ background: '#0B1020', border: '6px solid #2A3350' }}>
                  <div className="mono text-[14px] tracking-[0.1em] px-2 pt-1" style={{ color: X.grey }}>BC DEVICE · WORK LIST</div>
                  <div className="rounded-2xl p-4 mt-3" style={{ background: 'rgba(246,185,74,0.1)', border: `1.5px solid ${X.gold}88` }}>
                    <div className="mono text-[16px] font-bold">SX-7F3A-91</div>
                    <div className="text-[17px] mt-1" style={{ color: X.grey }}>Village UP-0417 · access failure</div>
                    <div className="text-[18px] mt-3 font-semibold">Visit. Offer iris or card + PIN. Help her register her own OTP number.</div>
                    <div className="mt-3"><Rail name="UIDAI / AePS" /></div>
                  </div>
                  {['Two more visits', 'One SHG referral'].map((t) => <div key={t} className="rounded-xl px-4 py-3 mt-2 text-[16px]" style={{ background: 'rgba(255,255,255,0.04)', color: X.dim }}>{t}</div>)}
                </div>
                <div>
                  <div className="text-[46px] font-extrabold leading-tight">Her agent gets one clear task.</div>
                  <div className="text-[24px] mt-4" style={{ color: X.grey }}>A work list inside the agent's existing BC device or app. No new app for Sunita.</div>
                  <div className="text-[22px] mt-4" style={{ color: X.goldSoft }}>Proposed: iris or card + PIN instead of the fingerprint that keeps failing. Shown as the proposed workflow, not a live integration.</div>
                </div>
              </div>
            )}
            {step === 3 && (
              <div className="flex items-center gap-16 h-full">
                <div className="text-center shrink-0">
                  <div className="w-[200px] h-[200px] rounded-full flex items-center justify-center mx-auto" style={{ background: 'rgba(53,208,186,0.14)', border: `3px solid ${X.teal}`, color: X.teal }}><Icon name="iris" size={110} stroke={1.4} /></div>
                  <div className="text-[30px] font-bold mt-5" style={{ color: X.teal }}>Pension drawn</div>
                  <div className="text-[19px]" style={{ color: X.grey }}>approved with her own iris</div>
                </div>
                <div>
                  <div className="rounded-[22px] rounded-bl-md p-6 max-w-[560px]" style={{ background: '#16213F', border: `1px solid ${X.line}` }}>
                    <div className="mono text-[14px]" style={{ color: X.grey }}>SMS · to a number she chose</div>
                    <div className="text-[24px] mt-2">A transaction was made on your account today. If this was not you, visit your bank.</div>
                  </div>
                  <div className="text-[21px] mt-5 max-w-[560px]" style={{ color: X.grey }}>No amount in the message, so a shared phone does not reveal her balance.</div>
                </div>
              </div>
            )}
            {step === 4 && (
              <div className="flex flex-col justify-center h-full">
                <div className="flex gap-4">
                  {Array.from({ length: MU_OF }, (_, i) => {
                    const used = [0, 1, 3, 4].includes(i);
                    return (
                      <motion.div key={i} className="w-[150px] h-[160px] rounded-2xl flex flex-col items-center justify-center" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.15 }} style={{ background: used ? 'rgba(53,208,186,0.14)' : 'rgba(255,255,255,0.03)', border: `2px ${used ? 'solid' : 'dashed'} ${used ? X.teal : X.dim}` }}>
                        <div className="mono text-[17px]" style={{ color: X.grey }}>Month {i + 1}</div>
                        <div className="mt-2" style={{ color: used ? X.teal : X.dim }}><Icon name={used ? 'check' : 'dashedCircle'} size={44} stroke={2.4} /></div>
                        <div className="mono text-[14px] mt-1" style={{ color: used ? X.teal : X.dim }}>{used ? 'her own iris' : 'no use'}</div>
                      </motion.div>
                    );
                  })}
                </div>
                <div className="flex items-center gap-4 mt-8">
                  <Marker kind="use" size={30} />
                  <span className="text-[44px] font-extrabold">4 of {MU_OF} months: meaningful use.</span>
                </div>
                <div className="text-[23px] mt-3" style={{ color: X.grey }}>Her marker turns teal. Her agent becomes eligible for the proposed ₹{REWARD}, paid only for meaningful use.</div>
              </div>
            )}
            {step === 5 && (
              <div className="h-full flex flex-col justify-center">
                <div className="text-[34px] font-bold leading-tight max-w-[1100px]">"A customer-initiated transaction, approved with her own fingerprint, iris or PIN, in at least {MU_N} of {MU_OF} months."</div>
                <div className="grid grid-cols-2 gap-8 mt-8">
                  <div className="rounded-2xl p-6" style={{ background: 'rgba(53,208,186,0.08)', border: `1px solid ${X.teal}55` }}>
                    <div className="mono text-[17px] tracking-[0.12em]" style={{ color: X.teal }}>COUNTS</div>
                    <ul className="mt-3 space-y-2 text-[21px]">
                      <li className="flex gap-3"><Icon name="check" size={22} className="text-teal mt-1" /> A withdrawal she approves herself</li>
                      <li className="flex gap-3"><Icon name="check" size={22} className="text-teal mt-1" /> A deposit or payment she starts</li>
                    </ul>
                  </div>
                  <div className="rounded-2xl p-6" style={{ background: 'rgba(255,138,61,0.08)', border: `1px solid ${X.orange}55` }}>
                    <div className="mono text-[17px] tracking-[0.12em]" style={{ color: X.orange }}>DOES NOT COUNT</div>
                    <ul className="mt-3 space-y-2 text-[21px]">
                      {['Government credits', 'Balance checks', 'Transactions approved by an agent', 'Transactions approved by a relative'].map((t) => <li key={t} className="flex gap-3"><span style={{ color: X.orange }}><Icon name="cross" size={22} /></span>{t}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      {step === 4 && (
        <button className="absolute mono text-[16px] tracking-[0.1em] uppercase rounded-full px-4 py-2 border hover:bg-white/5" style={{ left: 120, top: 860, color: X.grey, borderColor: X.line }} onClick={() => set({ mode: 'console', role: 'agent', expReturn: true })}>
          See a work list in the live console →
        </button>
      )}
    </>
  );
}
