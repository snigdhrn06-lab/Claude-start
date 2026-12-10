import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Icon } from '../../ui/Icon';
import { IconName } from '../../ui/iconPaths';
import { ChapterHead, Detail, EASE, Field, Reveal, X } from '../kit';
import type { ChapterProps } from './types';

interface View { id: string; who: string; sees: string; icon: IconName; full: string[]; blind: string; sunita: string }
const VIEWS: View[] = [
  { id: 'bank', who: 'Bank', sees: 'sees a silent account', icon: 'bank', full: ['Balance and credits arriving', 'No customer-initiated debit for months', 'Failed fingerprint checks at its own agents'], blind: 'Why the account went quiet.', sunita: 'Pension arrives. Nothing goes out. Three failed checks sit in a log nobody reads for this.' },
  { id: 'npci', who: 'NPCI', sees: 'sees payment movement', icon: 'atm', full: ['Which bank account receives benefit transfers (the mapper)', 'AePS transactions moving between banks'], blind: "The account's own history, and the village around it.", sunita: 'Her benefit is still mapped to this account. That is all it can see.' },
  { id: 'pfms', who: 'Government · PFMS', sees: 'sees a scheme ending', icon: 'book', full: ['Which schemes pay whom', 'When a scheme stops paying someone'], blind: 'Whether the money is used once it lands.', sunita: 'Her pension is paid on time. On paper, the scheme works.' },
  { id: 'bc', who: 'BC agent', sees: 'sees the village', icon: 'agent', full: ['Who came in, and who left without cash', 'Who moved away, who is unwell'], blind: 'The account data and how many others are at risk.', sunita: 'He saw her fingerprint fail. He has no way to flag it and no reason to.' },
];
const CX = 760;
const CY = 640;
const CW = 440;
const CH = 210;
const spread = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;

export function Ch02Blind({ step }: ChapterProps) {
  const reduce = useReducedMotion();
  const [sel, setSel] = useState<string | null>(null);
  const joined = step >= 1;
  const v = VIEWS.find((x) => x.id === sel) ?? null;

  return (
    <>
      <ChapterHead ch={2} />
      {VIEWS.map((view, i) => {
        const [sx, sy] = spread[i];
        const far = { x: CX + sx * 320 - CW / 2, y: CY + sy * 200 - CH / 2 };
        const near = { x: CX + sx * (CW / 2 + 30) - CW / 2, y: CY + sy * (CH / 2 + 30) - CH / 2 };
        const p = joined ? near : far;
        const on = sel === view.id;
        return (
          <motion.button
            key={view.id}
            onClick={() => setSel(on ? null : view.id)}
            className={`absolute rounded-[22px] p-6 flex flex-col justify-between ${sx > 0 ? 'text-right items-end' : 'text-left items-start'}`}
            style={{ width: CW, height: CH, background: on ? 'rgba(47,84,235,0.28)' : 'rgba(16,28,66,0.75)', border: `1.5px solid ${on ? X.royalSoft : X.line}` }}
            initial={reduce ? false : { opacity: 0, x: far.x, y: far.y + 30 }}
            animate={{ opacity: 1, x: p.x, y: p.y }}
            transition={{ duration: 1.1, delay: reduce ? 0 : joined ? 0 : i * 0.15, ease: EASE }}
            whileHover={{ scale: 1.02 }}
            aria-pressed={on}
          >
            <div className="flex items-center gap-3" style={{ color: X.royalSoft }}>
              <Icon name={view.icon} size={34} />
              <span className="mono text-[20px] font-bold tracking-[0.12em] uppercase text-paper">{view.who}</span>
            </div>
            <div className="text-[32px] font-bold leading-tight">{view.sees}</div>
            <div className="mono text-[15px] tracking-[0.1em] uppercase" style={{ color: X.grey }}>Select to see its view</div>
          </motion.button>
        );
      })}

      {/* the gap */}
      <motion.div className="absolute rounded-full flex flex-col items-center justify-center text-center pointer-events-none" style={{ left: CX - 105, top: CY - 105, width: 210, height: 210, background: X.navy, border: `3px dashed ${X.orange}` }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: joined ? 1 : 0, opacity: joined ? 1 : 0 }} transition={{ duration: 0.8, delay: joined ? 0.8 : 0, ease: EASE }}>
        <div className="text-[64px] font-extrabold leading-none" style={{ color: X.orange }}>?</div>
        <div className="text-[19px] mt-2 px-6 leading-tight" style={{ color: X.paper }}>Sunita's whole story</div>
      </motion.div>

      <div className="absolute" style={{ left: 1330, top: 360, width: 480 }}>
        {v ? (
          <Detail id={v.id} title={v.who} icon={v.icon} tone="royal" onClose={() => setSel(null)}>
            <Field k="Sees">
              <ul className="space-y-1">{v.full.map((f) => <li key={f} className="flex gap-2"><span style={{ color: X.teal }}>●</span>{f}</li>)}</ul>
            </Field>
            <Field k="Cannot see"><span style={{ color: X.orange }}>{v.blind}</span></Field>
            <Field k="About Sunita"><span className="italic">{v.sunita}</span></Field>
          </Detail>
        ) : (
          <>
            <Reveal on={step >= 0} className="text-[26px] leading-snug" style={{ color: X.grey }}>
              Each institution holds real data. The problem is not missing data. Each one sees a part.
            </Reveal>
            <Reveal on={step >= 2} className="mt-10 pl-6 border-l-4" style={{ borderColor: X.gold }}>
              <div className="text-[36px] font-bold leading-tight">No one puts the early signs together while there is still time to act.</div>
              <div className="text-[22px] mt-4" style={{ color: X.goldSoft }}>Setu does not merge these views. It reads the bank's own view earlier, and passes a small coded flag to people who can help.</div>
            </Reveal>
          </>
        )}
      </div>
    </>
  );
}
