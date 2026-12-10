import { useState } from 'react';
import { motion } from 'framer-motion';
import { factNum } from '../../data/facts';
import { Icon } from '../../ui/Icon';
import { IconName } from '../../ui/iconPaths';
import { CAUSE_COLORS } from '../../ui/palette';
import { ChapterHead, Detail, EASE, Field, Rail, Tag, X } from '../kit';
import type { ChapterProps } from './types';

const OD = factNum('pmjdy_od').toLocaleString('en-IN');

interface Cause { id: string; cause: string; icon: IconName; spot: string; fix: string; rail: string; signals: string[]; success: string; note?: string }
export const CAUSES: Cause[] = [
  { id: 'moved', cause: 'Moved, or owner died', icon: 'moved', spot: 'NPCI moved event; death record', fix: 'No visit. Merge, close or pay the nominee', rail: 'NPCI / UDGAM', signals: ['Benefit credits now mapped to another bank', 'A death record matched by the bank'], success: 'The account is merged, closed or settled with the nominee. No visit is wasted.' },
  { id: 'scheme', cause: 'Scheme ended', icon: 'rupeeSlash', spot: 'PFMS exit; no debits', fix: `Offer the ₹${OD} overdraft, only with consent`, rail: 'PMJDY', signals: ['PFMS shows the scheme stopped paying', 'No debits since the last credit'], success: 'She chooses whether to take the overdraft, and uses the account on her own terms.' },
  { id: 'access', cause: 'Cannot get money out', icon: 'fingerprint', spot: 'Fingerprint fails; no phone for OTP', fix: 'Iris or card + PIN; her own OTP number', rail: 'UIDAI / AePS', signals: ["Repeated fingerprint failures at her agent's machine", 'The OTP number belongs to someone else'], success: 'She withdraws with her own iris, card or PIN, and the OTP reaches a number she chose.' },
  { id: 'other', cause: 'Someone else runs it', icon: 'shg', spot: 'Unlike village peers; shared phone', fix: 'Women-only SHG route. Never freeze', rail: 'SHG', signals: ['Use pattern unlike others in her village', 'Phone shared with several accounts'], success: 'Transactions are approved with her own authentication.', note: 'A hypothesis the pilot will test.' },
  { id: 'never', cause: 'Never used', icon: 'camp', spot: 'Camp account; never debited', fix: 'First transaction at an SHG meeting', rail: 'SHG / NPCI', signals: ['Opened at a saturation camp', 'Never debited since opening'], success: 'A first customer-initiated transaction, then use in 3 of 6 months.' },
  { id: 'fine', cause: 'Does not need it', icon: 'check', spot: 'Stable balance', fix: 'Leave it alone', rail: 'None', signals: ['A steady balance with no sign of distress'], success: 'Nothing is spent. Not every quiet account is a problem.' },
];

export function Ch06Fix({ step }: ChapterProps) {
  const [sel, setSel] = useState<string | null>(null);
  const current = sel ?? (step >= 1 ? 'access' : null);
  const c = CAUSES.find((x) => x.id === current) ?? null;

  return (
    <>
      <ChapterHead ch={6} />
      <div className="absolute" style={{ left: 120, top: 330, width: 1150 }} role="table" aria-label="Causes and fixes">
        <div role="row" className="grid mono text-[15px] tracking-[0.12em] uppercase px-5 pb-3" style={{ gridTemplateColumns: '290px 270px 1fr', color: X.grey }}>
          <span role="columnheader">Cause</span><span role="columnheader">How Setu spots it</span><span role="columnheader">Intervention · rail</span>
        </div>
        {CAUSES.map((row, i) => {
          const on = current === row.id;
          const col = CAUSE_COLORS[i];
          return (
            <motion.button role="row" key={row.id} onClick={() => setSel(on ? null : row.id)} className="grid items-center w-full text-left px-5 py-3.5 mb-2 rounded-2xl" style={{ gridTemplateColumns: '290px 270px 1fr', background: on ? 'rgba(246,185,74,0.12)' : 'rgba(14,24,58,0.75)', border: `1.5px solid ${on ? X.gold : X.line}` }} initial={{ opacity: 0, x: -20 }} animate={{ opacity: current && !on ? 0.6 : 1, x: 0 }} transition={{ delay: i * 0.08, duration: 0.5, ease: EASE }} aria-pressed={on}>
              <span role="cell" className="flex items-center gap-3 text-[22px] font-bold">
                <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${col}22`, color: col }}><Icon name={row.icon} size={22} /></span>
                {row.cause}
              </span>
              <span role="cell" className="text-[19px] pr-4" style={{ color: X.grey }}>{row.spot}</span>
              <span role="cell" className="flex items-center justify-between gap-3 text-[20px]">
                <span>{row.fix}</span>
                <Rail name={row.rail} />
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="absolute" style={{ left: 1310, top: 330, width: 510 }}>
        {c ? (
          <Detail id={c.id} title={c.cause} icon={c.icon} onClose={() => setSel(null)}>
            {c.id === 'access' && <div className="mb-2"><Tag tone="gold">Sunita's likely cause</Tag></div>}
            <Field k="Signals"><ul className="space-y-1">{c.signals.map((s) => <li key={s} className="flex gap-2"><span style={{ color: X.gold }}>●</span>{s}</li>)}</ul></Field>
            <Field k="Action">{c.fix}</Field>
            <Field k="Rail"><Rail name={c.rail} /></Field>
            <Field k="What success looks like"><span style={{ color: X.teal }}>{c.success}</span></Field>
            {c.note && <Field k="Note"><span style={{ color: X.orange }}>{c.note}</span></Field>}
          </Detail>
        ) : (
          <div className="text-[25px] leading-snug" style={{ color: X.grey }}>
            One flag, one cause, one fix. A visit to every quiet account would waste the agent's time on people who moved away or are doing fine.
            <div className="text-[20px] mt-6" style={{ color: X.dim }}>Select a cause to see its signals, action, rail and what success looks like.</div>
          </div>
        )}
      </div>
    </>
  );
}
