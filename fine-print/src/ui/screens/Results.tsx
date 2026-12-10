import { useEffect } from 'react';
import { generateChatter } from '../../ai/client';
import { CONCEPTS, type QuarterResult, type Plan } from '../../engine';
import { scorePrediction, useStore } from '../../state/store';
import { MeasuredTable, EarnedTable, WorthTable } from '../components/LedgerTables';
import { MeasuredVsTrue } from '../components/MeasuredVsTrue';
import { Stamp } from '../components/Stamp';
import { fullCycle, lowestValueRm, planSentences, topBonus } from '../derive';
import { firstName, lakh, pct } from '../format';
import { METRIC_LABEL } from '../../engine';

/** Which plan sentences the quarter's gaming implicates (for the highlighter). */
function implicated(plan: Plan, r: QuarterResult): number[] {
  const ids = new Set(r.gamingFlags.map((f) => f.id));
  const s = planSentences(plan);
  const out: number[] = [];
  s.forEach((line, i) => {
    if (i === 0 && (ids.has('ghost_accounts') || ids.has('mis_selling') || ids.has('free_riding') || r.desk.serv < r.rms.length * 2)) out.push(i);
    if (/cap|300%|cliff|1\.5 times|raises next/.test(line) && ids.has('timing')) out.push(i);
  });
  return out;
}

export function Results() {
  const st = useStore();
  const q = st.viewQuarter >= 1 ? Math.min(st.viewQuarter, st.plans.length) : st.plans.length;
  const r = st.game.results[q - 1];
  useEffect(() => {
    const s = useStore.getState();
    if (!r || s.chatter[q] || !s.ai.checked || s.pending[`chat${q}`]) return;
    s.setPending(`chat${q}`, true);
    generateChatter(s.game, r, s.ai.available).then((lines) => { useStore.getState().setChatter(q, lines); useStore.getState().setPending(`chat${q}`, false); });
  }, [r, q, st.ai.checked]);
  if (!r) return <p>No results yet.</p>;
  const fc = fullCycle(st.game);
  const cur = fc[q] ?? 0, prev = fc[q - 1] ?? 0;
  const tops = topBonus(r);
  const low = lowestValueRm(r);
  const pred = st.predictions[q - 1];
  const score = scorePrediction(pred, r, prev, cur);
  const latest = q === st.plans.length;
  const marks = implicated(r.plan, r);
  const meanScore = r.rms.reduce((s, x) => s + x.score, 0) / r.rms.length;
  const sameName = tops.includes(low.rmId);
  const nextLabel = !latest ? `Back to Q${st.plans.length}` : q === 3 ? 'The Board arrives' : q === 4 ? 'Close the year: post-mortem' : `Plan Q${q + 1}`;
  const resignations = r.events.filter((e) => e.type === 'resignation');

  return (
    <div>
      <div className="screen-head">
        <div>
          <div className="kicker">Quarter {q} · Results</div>
          <h2>{sameName ? `Your best-paid RM did the least for the bank.` : cur < prev ? 'The scorecard and the ledger disagree.' : 'The quarter is in.'}</h2>
        </div>
        <div className="btn-row no-print">
          {q > 1 && <button className="btn small" onClick={() => st.goTo('results', q - 1)}>← Q{q - 1}</button>}
          {q < st.plans.length && <button className="btn small" onClick={() => st.goTo('results', q + 1)}>Q{q + 1} →</button>}
        </div>
      </div>

      <div className="verdict">
        <div><div className="lbl">Scorecard average</div><div className="big blue">{pct(meanScore)}</div><div className="tiny muted">of target</div></div>
        <div><div className="lbl">Bonuses paid</div><div className="big">{lakh(r.desk.bonusTotal)}</div></div>
        <div><div className="lbl">Recognised this quarter</div><div className="big">{lakh(r.desk.trueValue)}</div></div>
        <div><div className="lbl">Full-cycle value</div><div className={`big ${cur < 0 ? 'red' : 'green'}`}>{lakh(cur)}</div><div className="tiny muted">{cur >= prev ? '▲' : '▼'} vs {lakh(prev)} in Q{q - 1}</div></div>
      </div>

      {resignations.map((e) => e.type === 'resignation' && (
        <p key={e.rmId} className="event-line">{e.name} has resigned. {e.replacementName} joins next quarter. <Stamp red>Resigned</Stamp></p>
      ))}

      <div className="two-ledgers">
        <section className="ledger-col sheet" aria-label="Measured ledger"><MeasuredTable r={r} circled={tops} /></section>
        <section className="ledger-col sheet" aria-label="Earned ledger">
          <EarnedTable r={r} fullCycle={cur} />
          <div style={{ marginTop: 'var(--s3)' }}><WorthTable r={r} circled={[low.rmId]} /></div>
        </section>
      </div>

      <div className="two-ledgers" style={{ marginTop: 'var(--s3)' }}>
        <section className="sheet" aria-labelledby="pred-h">
          <h4 id="pred-h">Your predictions</h4>
          {score && pred ? (
            <ul className="preds">
              <li><span className={`tick ${score.topBonus ? 'green' : 'red'}`} aria-label={score.topBonus ? 'correct' : 'wrong'}>{score.topBonus ? '✓' : '✗'}</span><span>Biggest bonus: you said <strong>{firstName(st.game.rms.find((x) => x.persona.id === pred.topBonus)?.persona.name ?? r.rms.find((x) => x.rmId === pred.topBonus)?.name ?? '–')}</strong>; it was {tops.map((id) => firstName(r.rms.find((x) => x.rmId === id)!.name)).join(' and ') || 'nobody'}.</span></li>
              <li><span className={`tick ${score.trueDir ? 'green' : 'red'}`} aria-label={score.trueDir ? 'correct' : 'wrong'}>{score.trueDir ? '✓' : '✗'}</span><span>True value: you said <strong>{pred.trueDir}</strong>; it was {cur >= prev ? 'higher' : 'lower'} ({lakh(prev)} → {lakh(cur)}, full cycle).</span></li>
              <li><span className={`tick ${score.gamed ? 'green' : 'red'}`} aria-label={score.gamed ? 'correct' : 'wrong'}>{score.gamed ? '✓' : '✗'}</span><span>Gamed: you said <strong>{pred.gamed === 'none' ? 'none' : METRIC_LABEL[pred.gamed!]}</strong>; {r.gamingFlags.length ? [...new Set(r.gamingFlags.map((f) => METRIC_LABEL[f.metric]))].join(' and ') : 'nothing was flagged'}.</span></li>
            </ul>
          ) : <p className="small muted">No prediction recorded.</p>}
          {score && <p className="small" style={{ marginTop: 8 }}><strong>{score.correct} of 3</strong> correct.</p>}

          <h4 style={{ marginTop: 'var(--s3)' }}>What the auditors flagged</h4>
          {r.gamingFlags.length ? (
            <ul className="flags">{r.gamingFlags.map((f) => <li key={f.id}><strong>{METRIC_LABEL[f.metric]}:</strong> {f.detail}.</li>)}</ul>
          ) : <p className="small muted">No gaming flagged this quarter.</p>}
        </section>

        <section className="sheet" aria-labelledby="annot-h">
          <h4 id="annot-h">Your plan, annotated</h4>
          <ol className="annot-plan">
            {planSentences(r.plan).map((s, i) => <li key={i}>{marks.includes(i) ? <span className="hl">{s}</span> : s}</li>)}
          </ol>
          {r.conceptsEncountered.length > 0 && (
            <div className="notes-col" style={{ marginTop: 'var(--s2)' }}>
              {r.conceptsEncountered.map((c) => (
                <p key={c} className="margin-note">{CONCEPTS[c].margin} {CONCEPTS[c].plain}<span className="src">{CONCEPTS[c].name} · {CONCEPTS[c].source}</span></p>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="sheet" style={{ marginTop: 'var(--s3)' }} aria-labelledby="chart-h">
        <h4 id="chart-h">Measured versus true, so far</h4>
        <MeasuredVsTrue game={st.game} upTo={q} />
      </section>

      <div className="btn-row no-print" style={{ marginTop: 'var(--s4)' }}>
        <button className="btn" onClick={() => st.goTo('investigate', q)}>Investigate: interview your RMs</button>
        <button className="btn primary" onClick={() => (latest ? st.nextFromResults() : st.goTo('results', st.plans.length))}>{nextLabel}</button>
        {latest && q === 4 && st.postmortem.step >= 4 && <button className="btn" onClick={() => st.goTo('report')}>Open your report</button>}
      </div>
    </div>
  );
}
