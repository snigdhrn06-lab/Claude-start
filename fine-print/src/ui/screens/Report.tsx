import { useMemo } from 'react';
import { CONCEPTS, REFERENCE_PLANS, simulateRun, createInitialState, simulateQuarter, type Plan } from '../../engine';
import { scorePrediction, useStore } from '../../state/store';
import { MeasuredVsTrue } from '../components/MeasuredVsTrue';
import { Rubric } from '../components/Rubric';
import { fullCycle, planSentences } from '../derive';
import { lakh, pct } from '../format';
import { exportCSV, exportJSON } from '../exports';

function runGame(seed: number, plans: Plan[]) {
  let g = createInitialState(seed);
  for (const p of plans) g = simulateQuarter(g, p).next;
  return g;
}

export function Report() {
  const st = useStore();
  const g = st.game;
  const fc = fullCycle(g);
  const total = g.results.at(-1)?.cumulativeTrueValue ?? 0;
  const refs = useMemo(() => {
    const sq = REFERENCE_PLANS.statusQuo, th = REFERENCE_PLANS.theoryInformed;
    return {
      sq: simulateRun([sq, sq, sq, sq], st.seed).at(-1)!.cumulativeTrueValue,
      th: simulateRun([th, th, th, th], st.seed).at(-1)!.cumulativeTrueValue,
      thGame: runGame(st.seed, [th, th, th, th]),
    };
  }, [st.seed]);
  const preds = g.results.map((r, i) => scorePrediction(st.predictions[i], r, fc[r.quarter - 1] ?? 0, fc[r.quarter] ?? 0));
  const correct = preds.reduce((s, p) => s + (p?.correct ?? 0), 0);
  const end = g.results[3]?.desk;

  return (
    <div className="report">
      <div className="screen-head no-print">
        <div><div className="kicker">Your report</div><h2>The year on paper</h2></div>
        <div className="btn-row">
          <button className="btn" onClick={() => window.print()}>Print or save as PDF</button>
          <button className="btn" onClick={() => exportJSON(st)}>Export JSON</button>
          <button className="btn" onClick={() => exportCSV(g, st.seed)}>Export CSV</button>
          <button className="btn" onClick={() => st.goTo('sandbox')}>Sandbox</button>
          <button className="btn ghost" onClick={() => st.goTo('postmortem')}>Post-mortem</button>
        </div>
      </div>

      <article className="sheet">
        <div className="letterhead"><span>The Fine Print · Kaveri Bank Bengaluru wealth desk</span><span>Seed {st.seed}</span></div>
        <h2>Annual review</h2>
        <div className="verdict">
          <div><div className="lbl">Your true value, full year</div><div className={`big ${total < 0 ? 'red' : 'green'}`}>{lakh(total)}</div></div>
          <div><div className="lbl">Status-quo plan</div><div className="big">{lakh(refs.sq)}</div><div className="tiny muted">50% variable on premium and accounts, 200% cap</div></div>
          <div><div className="lbl">Theory-informed plan</div><div className="big">{lakh(refs.th)}</div><div className="tiny muted">premium, persistency, CSAT and team; funded accounts; clawback; audit</div></div>
          <div><div className="lbl">Predictions</div><div className="big">{correct}/{g.results.length * 3}</div></div>
        </div>
        <MeasuredVsTrue game={g} compare={{ label: 'the theory-informed plan', game: refs.thGame }} />
      </article>

      <article className="sheet">
        <h3>Quarter by quarter</h3>
        <div className="table-scroll">
          <table className="ledger">
            <thead><tr><th scope="col">Quarter</th><th scope="col">Scorecard</th><th scope="col">Premium</th><th scope="col">Bonuses</th><th scope="col">Recognised</th><th scope="col">Full cycle</th><th scope="col">Predictions</th></tr></thead>
            <tbody>
              {g.results.map((r, i) => (
                <tr key={r.quarter}>
                  <td className="name">Q{r.quarter}</td>
                  <td>{pct(r.rms.reduce((s, x) => s + x.score, 0) / r.rms.length)}</td>
                  <td>{r.desk.premium.toFixed(1)}</td><td>{r.desk.bonusTotal.toFixed(2)}</td><td>{r.desk.trueValue.toFixed(1)}</td>
                  <td className={(fc[r.quarter] ?? 0) < 0 ? 'red' : ''}>{(fc[r.quarter] ?? 0).toFixed(1)}</td>
                  <td>{preds[i]?.correct ?? '–'}/3</td>
                </tr>
              ))}
            </tbody>
            {end?.endProvision !== undefined && <tfoot><tr><td className="name">Year-end provision</td><td colSpan={3} /><td>{end.endProvision.toFixed(1)}</td><td /><td /></tr></tfoot>}
          </table>
        </div>
        <p className="tiny muted">₹ lakh. Recognised values plus the year-end provision add up to your total.</p>
      </article>

      <article className="sheet">
        <h3>Your plans</h3>
        {st.plans.map((p, i) => (
          <div key={i} style={{ marginBottom: 'var(--s2)' }}>
            <h4>Q{i + 1}</h4>
            <ul className="small">{planSentences(p).map((s, j) => <li key={j}>{s}</li>)}</ul>
          </div>
        ))}
      </article>

      <article className="sheet">
        <h3>What you ran into</h3>
        {g.concepts.length ? (
          <ul>{g.concepts.map((c) => <li key={c}><strong>{CONCEPTS[c].name}.</strong> {CONCEPTS[c].plain} <span className="tiny muted">({CONCEPTS[c].source})</span></li>)}</ul>
        ) : <p className="small muted">No named effects were triggered.</p>}
        <p className="small">You held {st.interviews.length} interview{st.interviews.length === 1 ? '' : 's'} over the year.</p>
      </article>

      <article className="sheet">
        <h3>Reflection</h3>
        {st.postmortem.reflection ? <p className="prose" style={{ whiteSpace: 'pre-wrap' }}>{st.postmortem.reflection}</p> : <p className="small muted">Not written yet.</p>}
        {st.postmortem.feedback && <Rubric feedback={st.postmortem.feedback} />}
      </article>
    </div>
  );
}
