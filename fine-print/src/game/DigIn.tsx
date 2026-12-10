import { useMemo, useState } from 'react';
import { REASONS, type GameState, type LedgerItem, type QuarterResult } from '../engine';
import { buildRMFacts } from '../ai/facts';
import { CHIP_TOPICS } from '../ai/fallbacks';
import { interview } from '../ai/client';
import type { InterviewEntry } from '../state/store';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { Avatar, firstName, stateFor } from './Avatar';
import { lakh } from './describe';
import s from './game.module.css';

const KIND_LABEL: Record<LedgerItem['kind'], string> = {
  margin: 'Profit on sales', accounts: 'Value of funded accounts', book: 'Value of service', fixedPay: 'Salary', bonus: 'Bonus', prize: 'Prize',
  remediation: 'Refunds to mis-sold clients', lapse: 'Cancelled policies', clawback: 'Bonus taken back', audit: 'Audit cost', hiring: 'Hiring a replacement',
  inspection: 'Regulator fine', viral: 'Bad press', provision: 'Provision for later costs',
};
const EVIDENCE_LABEL: Record<string, (v: number) => string> = {
  'ledger.zero_balance_accounts': (v) => `${v} empty accounts in the ledger`,
  'ledger.unsuitable_premium': (v) => `₹${v}L of policies that don't fit the client`,
  'audit_findings.ghost_accounts_found': (v) => `Audit found ${v} ghost accounts`,
  'audit_findings.mis_sold_premium_found': (v) => `Audit found ₹${v}L mis-sold`,
};
const ENVELOPES = 3;

/** Why each number happened: a per-RM waterfall, then three sealed questions. Evidence opens doors. */
export function DigIn({ state, result, focus, interviews, onInterview, aiOn }: { state: GameState; result: QuarterResult; focus?: string[]; interviews: InterviewEntry[]; onInterview: (e: InterviewEntry) => void; aiOn: boolean }) {
  const ordered = useMemo(() => [...result.rms].sort((a, b) => ((focus ?? []).includes(b.rmId) ? 1 : 0) - ((focus ?? []).includes(a.rmId) ? 1 : 0) || a.slot - b.slot), [result, focus]);
  const [rmId, setRmId] = useState(() => [...result.rms].sort((a, b) => a.trueValueOrigin - b.trueValueOrigin)[0].rmId);
  const [evidence, setEvidence] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rm = result.rms.find((r) => r.rmId === rmId)!;
  const items = state.ledger.filter((it) => it.rmId === rmId && it.quarterOrigin === result.quarter);
  const groups = Object.entries(items.reduce<Record<string, number>>((acc, it) => { acc[it.kind] = (acc[it.kind] ?? 0) + it.amount; return acc; }, {}))
    .filter(([, v]) => Math.abs(v) > 0.005).sort((a, b) => b[1] - a[1]) as [LedgerItem['kind'], number][];
  const max = Math.max(0.5, ...groups.map(([, v]) => Math.abs(v)));
  const facts = useMemo(() => buildRMFacts(state, result, rmId), [state, result, rmId]);
  const evid = Object.entries(facts?.evidence ?? {}).filter(([k]) => EVIDENCE_LABEL[k]);
  const used = interviews.length;
  const mine = interviews.filter((i) => i.rmId === rmId);

  async function ask(topic: string, question: string) {
    if (busy || used >= ENVELOPES) return;
    setBusy(true);
    try { onInterview(await interview(state, result, rmId, question, evidence, aiOn, topic)); setEvidence(null); } finally { setBusy(false); }
  }
  const confession = (e: InterviewEntry) => e.evidence && e.disclosed.some((c) => REASONS[c].disclosure !== 'open');

  let run = 0;
  return (
    <div className={s.dig}>
      <div className={s.rmTabs} role="tablist" aria-label="Relationship managers">
        {ordered.map((r) => (
          <button key={r.rmId} role="tab" aria-selected={r.rmId === rmId} className={s.rmTab} onClick={() => { setRmId(r.rmId); setEvidence(null); }}>
            <Avatar id={r.rmId} name={r.name} size={40} state={stateFor(r, { reveal: true })} title="" />
            <span>{firstName(r.name)}</span>
            <span className={`num ${r.trueValueOrigin >= 0 ? 'real' : 'leak'}`}>{lakh(r.trueValueOrigin)}</span>
          </button>
        ))}
      </div>
      <div className={s.digGrid}>
        <section className={s.panel} aria-labelledby="wf-h">
          <h3 id="wf-h">Where {firstName(rm.name)}’s {lakh(rm.trueValueOrigin)} came from</h3>
          <p className={s.help}>Effort: {Object.entries(rm.allocation).filter(([, v]) => v > 0).map(([k, v]) => `${v} on ${({ ADV: 'honest advice', PUSH: 'hard-selling', ACQ: 'real new accounts', GHOST: 'ghost accounts', SERV: 'looking after clients', REF: 'passing leads', COAST: 'coasting' } as Record<string, string>)[k]}`).join(', ')}.</p>
          <ol className={s.waterfall}>
            {groups.map(([k, v]) => {
              const from = run; run += v;
              const left = 50 + (Math.min(from, run) / max) * 25;
              return (
                <li key={k} className={s.wfRow}>
                  <span className={s.wfName}>{KIND_LABEL[k]}</span>
                  <span className={s.wfTrack}><i className={v >= 0 ? s.fillReal : s.fillLeak} style={{ left: `${left}%`, width: `${(Math.abs(v) / max) * 25}%` }} /></span>
                  <span className={`num ${v >= 0 ? 'real' : 'leak'}`}>{lakh(v)}</span>
                </li>
              );
            })}
            <li className={`${s.wfRow} ${s.wfTotal}`}><span className={s.wfName}>Real profit</span><span /><span className={`num ${rm.trueValueOrigin >= 0 ? 'real' : 'leak'}`}>{lakh(rm.trueValueOrigin)}</span></li>
          </ol>
        </section>

        <section className={s.panel} aria-labelledby="iv-h">
          <h3 id="iv-h">Ask {firstName(rm.name)}</h3>
          <div className={s.envelopes} aria-label={`${ENVELOPES - used} of ${ENVELOPES} questions left`}>
            {Array.from({ length: ENVELOPES }, (_, i) => <span key={i} className={`${s.envelope} ${i < used ? s.opened : ''}`}><Icon name="envelope" size={18} /></span>)}
            <span className={s.help}>{ENVELOPES - used} questions left this quarter</span>
          </div>
          {evid.length > 0 && (
            <div className={s.evidence}>
              <span className="eyebrow">Bring evidence</span>
              {evid.map(([k, v]) => <button key={k} type="button" className={s.chip} aria-pressed={evidence === k} onClick={() => setEvidence(evidence === k ? null : k)}><Icon name="search" size={14} /> {EVIDENCE_LABEL[k](v)}</button>)}
            </div>
          )}
          <div className={s.chips}>
            {CHIP_TOPICS.slice(0, 4).map((c) => <Button key={c.topic} size="sm" variant="secondary" disabled={busy || used >= ENVELOPES} onClick={() => ask(c.topic, c.question)}>{c.label}</Button>)}
          </div>
          <div className={s.replies} aria-live="polite">
            {busy && <p className={s.help}>{firstName(rm.name)} is thinking…</p>}
            {[...mine].reverse().map((e, i) => (
              <article key={i} className={s.reply}>
                <div className={s.replyHead}>
                  <span className={s.help}>{e.question}{e.evidence ? ' (with evidence)' : ''}</span>
                  <span className={e.source === 'ai' ? 'tag-ai' : 'tag-scripted'}>{e.source === 'ai' ? 'AI' : 'Scripted'}</span>
                </div>
                <p className="voice">“{e.reply}”</p>
                {confession(e) && <span className={s.badge}><Icon name="stamp" size={14} /> Confession</span>}
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
