import { Fragment, useState } from 'react';
import { REASONS, type ReasonCode } from '../../engine';
import { useStore } from '../../state/store';
import { interview } from '../../ai/client';
import { attachableEvidence, rmEvidence } from '../../ai/facts';
import { CHIP_TOPICS } from '../../ai/fallbacks';
import { Monogram } from '../components/Monogram';
import { AllocationBar, ActionLegend, allocText } from '../components/AllocationBar';
import { Waterfall } from '../components/Waterfall';
import { firstName, lakh, num } from '../format';

const LIMIT = 3;
const EVIDENCE_LABEL: Record<string, string> = {
  'audit_findings.ghost_accounts_found': 'Audit: zero-balance accounts found',
  'audit_findings.mis_sold_premium_found': 'Audit: mis-sold premium found (₹L)',
  'inspection_findings.ghost_accounts_found': 'Board inspection: zero-balance accounts',
  'inspection_findings.mis_sold_premium_found': 'Board inspection: mis-sold premium (₹L)',
  'ledger.zero_balance_accounts': 'Ledger: zero-balance accounts',
  'ledger.unsuitable_premium': 'Ledger: unsuitable premium (₹L)',
};

export function Investigate() {
  const st = useStore();
  const q = Math.max(1, Math.min(st.viewQuarter || st.plans.length, st.plans.length));
  const r = st.game.results[q - 1];
  const [text, setText] = useState('');
  const [evidence, setEvidence] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!r) return null;
  const rmId = r.rms.some((x) => x.rmId === st.investigateRm) ? st.investigateRm : r.rms[0].rmId;
  const rm = r.rms.find((x) => x.rmId === rmId)!;
  const prev = q > 1 ? st.game.results[q - 2].rms.find((x) => x.rmId === rmId) : null;
  const used = st.interviews.filter((i) => i.quarter === q).length;
  const left = LIMIT - used;
  const ev = rmEvidence(st.game, q, rm);
  const attachable = attachableEvidence(ev);
  const transcript = st.interviews.filter((i) => i.quarter === q && i.rmId === rmId);
  const learned = [...new Set(st.interviews.filter((i) => i.quarter === q && i.rmId === rmId).flatMap((i) => i.disclosed))] as ReasonCode[];
  const runnerGap = rm.utility - rm.runnerUp.utility;

  const ask = async (question: string, chipTopic?: string) => {
    if (!question.trim() || left <= 0 || busy) return;
    setBusy(true);
    try {
      const e = await interview(st.game, r, rmId, question.trim(), evidence, st.ai.available, chipTopic);
      st.addInterview(e);
      setText('');
      setEvidence(null);
    } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="screen-head">
        <div>
          <div className="kicker">Quarter {q} · Investigation</div>
          <h2>Why did they do that?</h2>
        </div>
        <div className="btn-row no-print">
          <span className="small mono" aria-live="polite">{left} of {LIMIT} interviews left this quarter</span>
          <button className="btn" onClick={() => st.goTo('results', q)}>Back to results</button>
        </div>
      </div>
      <div className="inv-grid">
        <nav aria-label="RMs">
          <ul className="rm-list">
            {r.rms.map((x) => (
              <li key={x.rmId}><button aria-current={x.rmId === rmId} onClick={() => st.setInvestigateRm(x.rmId)}><Monogram name={x.name} size={28} struck={x.resigned} />{x.name}</button></li>
            ))}
          </ul>
        </nav>
        <div>
          <section className="sheet" aria-labelledby="rm-h">
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 12 }}>
              <Monogram name={rm.name} size={48} struck={rm.resigned} />
              <div><h3 id="rm-h" style={{ margin: 0 }}>{rm.name}</h3><div className="tiny muted">Bonus {lakh(rm.bonus, 2)} · worth to the bank {lakh(rm.trueValueOrigin, 2)} (full cycle)</div></div>
            </div>
            <h4>How {firstName(rm.name)} spent the quarter</h4>
            <AllocationBar a={rm.allocation} height={22} label={`${firstName(rm.name)} Q${q}`} />
            <p className="tiny mono" style={{ marginTop: 4 }}>{allocText(rm.allocation)}{rm.timing === 1 ? ' · pulled sales forward' : rm.timing === -1 ? ' · held sales back' : ''}</p>
            {prev && (<><div className="tiny muted" style={{ marginTop: 8 }}>Q{q - 1}</div><AllocationBar a={prev.allocation} height={14} label={`${firstName(rm.name)} Q${q - 1}`} /></>)}
            <div style={{ marginTop: 8 }}><ActionLegend /></div>

            <h4 style={{ marginTop: 'var(--s3)' }}>What {firstName(rm.name)} weighed up</h4>
            <p className="small muted">Each RM picks the split of their ten effort units that is best for them under your plan. These are the terms of that choice for the option they picked.</p>
            <Waterfall breakdown={rm.utilityBreakdown} total={rm.utility} />
            <p className="tiny muted" style={{ marginTop: 8 }}>
              The next-best option ({allocText(rm.runnerUp.allocation)}{rm.runnerUp.timing ? (rm.runnerUp.timing === 1 ? ', pulling sales forward' : ', holding sales back') : ''}) was worth {num(runnerGap, 2)} less to them.
            </p>
          </section>

          <section className="sheet" aria-labelledby="int-h">
            <h4 id="int-h">Interview {firstName(rm.name)}</h4>
            {transcript.length === 0 && <p className="small muted">Ask about pay, accounts, products, servicing, timing or the team. RMs volunteer what they're comfortable with; some things they'll only admit if you show them evidence.</p>}
            <ul className="transcript" aria-live="polite">
              {transcript.map((t, i) => (
                <li key={i}>
                  <div className="q">You: {t.question}{t.evidence && <span className="tiny blue"> · with evidence attached</span>}</div>
                  <div className="a">{t.reply}</div>
                  <div className="meta"><span className={`label-chip ${t.source}`}>{t.source === 'ai' ? 'AI' : 'Scripted'}</span><span>tone: {t.mood}</span></div>
                </li>
              ))}
            </ul>
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {CHIP_TOPICS.map((c) => <button key={c.topic} className="chip" disabled={left <= 0 || busy} onClick={() => ask(c.question, c.topic)}>{c.label}</button>)}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); ask(text); }}>
              <label htmlFor="q-text" className="small">Or ask in your own words</label>
              <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                <input id="q-text" type="text" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} disabled={left <= 0 || busy} placeholder={`Ask ${firstName(rm.name)} a question…`} style={{ flex: '1 1 260px' }} />
                <button className="btn primary" type="submit" disabled={left <= 0 || busy || !text.trim()}>{busy ? 'Listening…' : 'Ask'}</button>
              </div>
              {attachable.length > 0 && (
                <fieldset style={{ border: 0, padding: 0, margin: '10px 0 0' }}>
                  <legend className="small">Attach audit findings</legend>
                  <div className="chip-row">
                    {attachable.map(([k, v]) => <button type="button" key={k} className="chip" aria-pressed={evidence === k} onClick={() => setEvidence(evidence === k ? null : k)}>{EVIDENCE_LABEL[k] ?? k}: {v}</button>)}
                  </div>
                </fieldset>
              )}
              {attachable.length === 0 && <p className="tiny muted" style={{ marginTop: 8 }}>No audit or inspection findings on file for {firstName(rm.name)} this quarter{q < 3 ? '; file audits open in Q3' : ''}.</p>}
            </form>
            {left <= 0 && <p className="small" style={{ marginTop: 8 }}>You've used this quarter's interviews.</p>}
          </section>

          <section className="sheet" aria-labelledby="learned-h">
            <h4 id="learned-h">What you have learned about {firstName(rm.name)} in Q{q}</h4>
            {learned.length ? <ul className="flags">{learned.map((c) => <li key={c}><strong>{REASONS[c].title}.</strong></li>)}</ul> : <p className="small muted">Nothing yet.</p>}
            {Object.keys(ev).length > 0 && (
              <><h4 style={{ marginTop: 'var(--s2)' }}>On file</h4><dl className="kv">{Object.entries(ev).map(([k, v]) => <Fragment key={k}><dt>{EVIDENCE_LABEL[k] ?? k}</dt><dd>{v}</dd></Fragment>)}</dl></>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
