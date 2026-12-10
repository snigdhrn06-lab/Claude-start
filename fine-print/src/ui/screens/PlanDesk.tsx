import { useState } from 'react';
import { motion } from 'framer-motion';
import { METRICS, sanitisePlan, type Metric } from '../../engine';
import { useStore, workingQuarter } from '../../state/store';
import { PlanDocument } from '../components/PlanDocument';
import { PredictionSlip } from '../components/PredictionSlip';
import { activeWeights, planCosts, planDiff, planSentences } from '../derive';
import { lakh } from '../format';
import { EASE_OUT, usePrefersReducedMotion } from '../motion';

export function PlanDesk() {
  const st = useStore();
  const q = workingQuarter(st);
  const prev = st.plans[q - 2] ?? null;
  const reduced = usePrefersReducedMotion();
  const [stamping, setStamping] = useState(false);
  const pred = st.predictions[q - 1] ?? { topBonus: null, trueDir: null, gamed: null };
  const ready = !!pred.topBonus && !!pred.trueDir && !!pred.gamed;
  const costs = planCosts(st.draft);
  const diff = planDiff(prev, st.draft);
  const lastRms = st.game.results.at(-1)?.rms ?? null;
  const rms = st.game.rms.map((r) => ({ id: r.persona.id, name: r.persona.name }));
  const metrics: Metric[] = METRICS.filter((m) => activeWeights(sanitisePlan(st.draft)).some(([k]) => k === m));
  const newClauses = q === 2 ? 'Q2 opens the account rule, the complaint gate, and the persistency and team measures.' : q === 3 ? 'Q3 opens clawback, file audits, the target ratchet and a tournament.' : null;

  const doSign = () => {
    if (!ready || stamping) return;
    if (reduced) { st.sign(); return; }
    setStamping(true);
    setTimeout(() => { setStamping(false); st.sign(); }, 650);
  };

  return (
    <div>
      <div className="screen-head">
        <div>
          <div className="kicker">Quarter {q} of 4 · Plan desk</div>
          <h2>{q === 1 ? 'Write the bonus plan' : `Revise the plan for Q${q}`}</h2>
        </div>
        {q > 1 && <button className="btn ghost" onClick={() => st.goTo('results', q - 1)}>Back to Q{q - 1} results</button>}
      </div>

      {!st.coachSeen && q === 1 && (
        <div className="coach-mark" role="note">
          <strong>How this works.</strong> Each clause is a lever. The right-hand column reads your plan back in plain English and shows its cost before anyone changes behaviour.
          When you are ready, press <em>Predict and sign</em>.
          <div><button className="btn small" onClick={st.markCoachSeen}>Got it</button></div>
        </div>
      )}
      {newClauses && <p className="small"><span className="hl">{newClauses}</span></p>}

      <div className="plan-grid">
        <div className="sheet">
          <div className="letterhead"><span>Kaveri Bank · Wealth desk incentive plan</span><span>Effective Q{q}</span></div>
          <PlanDocument plan={st.draft} onChange={st.setDraft} quarter={q} prev={prev} />
        </div>
        <aside className="summary-box" aria-labelledby="sum-h">
          <h4 id="sum-h">The plan, as your RMs will read it</h4>
          {planSentences(st.draft).map((s, i) => <p key={i}>{s}</p>)}
          {diff.length > 0 && (<><h4>Changed since Q{q - 1}</h4><ul className="diff">{diff.map((d) => <li key={d}>{d}</li>)}</ul></>)}
          {prev && diff.length === 0 && <p className="small muted">No changes from Q{q - 1}.</p>}
          <h4>Cost per quarter, before behaviour changes</h4>
          <dl className="kv">
            <dt>Fixed salaries</dt><dd>{lakh(costs.fixed)}</dd>
            <dt>Bonuses at 100% of target</dt><dd>{lakh(costs.atTarget)}</dd>
            <dt>Bonuses if all hit the cap</dt><dd>{lakh(costs.atCap)}</dd>
            {costs.audit > 0 && <><dt>Audit</dt><dd>{lakh(costs.audit)}</dd></>}
            {costs.prize > 0 && <><dt>Tournament prize</dt><dd>{lakh(costs.prize)}</dd></>}
          </dl>
          {lastRms && <p className="tiny muted" style={{ marginTop: 8 }}>Last quarter the desk paid {lakh(lastRms.reduce((s, r) => s + r.bonus, 0))} in bonuses.</p>}
          {!st.predicting && (
            <div className="btn-row" style={{ marginTop: 'var(--s2)' }}>
              <button className="btn primary" onClick={() => st.setPredicting(true)}>Predict and sign</button>
            </div>
          )}
        </aside>
      </div>

      {st.predicting && (
        <motion.div initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }} style={{ position: 'relative', maxWidth: 820 }}>
          <PredictionSlip pred={pred} onChange={st.setPrediction} rms={rms} metrics={metrics.length ? metrics : ['premium']} quarter={q} />
          <div className="btn-row" style={{ marginTop: 'var(--s2)' }}>
            <button className="btn primary" disabled={!ready || stamping} onClick={doSign} aria-describedby="sign-help">Sign the plan for Q{q}</button>
            <button className="btn ghost" onClick={() => st.setPredicting(false)}>Keep editing</button>
            <span id="sign-help" className="tiny muted">{ready ? 'Signing runs the quarter. You cannot change this quarter afterwards.' : 'Answer all three predictions to sign.'}</span>
          </div>
          {stamping && (
            <motion.div className="stamp" style={{ position: 'absolute', right: 24, top: 24, fontSize: 24 }} initial={{ scale: 2, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} transition={{ duration: 0.3, ease: EASE_OUT }}>
              Signed · Q{q}
            </motion.div>
          )}
        </motion.div>
      )}
    </div>
  );
}
