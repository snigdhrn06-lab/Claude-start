import { useMemo, useState } from 'react';
import { REFERENCE_PLANS, ZERO_VARIABLE_PLAN, createInitialState, sanitisePlan, simulateQuarter, type Plan } from '../../engine';
import { useStore } from '../../state/store';
import { PlanDocument } from '../components/PlanDocument';
import { MeasuredVsTrue } from '../components/MeasuredVsTrue';
import { fullCycle, planSentences } from '../derive';
import { lakh } from '../format';

function run(seed: number, plans: Plan[]) {
  let g = createInitialState(seed);
  for (const p of plans) g = simulateQuarter(g, p).next;
  return g;
}

export function Sandbox() {
  const st = useStore();
  const [branch, setBranch] = useState(Math.max(0, Math.min(3, st.plans.length - 1)));
  const [plan, setPlan] = useState<Plan>(() => sanitisePlan(st.plans[branch] ?? st.draft));
  const [last, setLast] = useState<number | null>(null);
  const yours = st.game.results.at(-1)?.cumulativeTrueValue ?? null;
  const refs = useMemo(() => {
    const mk = (p: Plan) => run(st.seed, [p, p, p, p]).results.at(-1)!.cumulativeTrueValue;
    return { sq: mk(REFERENCE_PLANS.statusQuo), th: mk(REFERENCE_PLANS.theoryInformed), zero: mk(ZERO_VARIABLE_PLAN) };
  }, [st.seed]);

  const plansFor = (b: number, p: Plan) => {
    const keep = st.plans.slice(0, b);
    const fill = st.plans.length ? keep : [];
    return [...fill, ...Array.from({ length: 4 - fill.length }, () => sanitisePlan(p))];
  };
  const current = st.sandbox.find((x) => x.id === last) ?? st.sandbox.at(-1) ?? null;
  const currentGame = useMemo(() => (current ? run(st.seed, current.plans) : null), [current, st.seed]);

  const doRun = () => {
    const plans = plansFor(branch, plan);
    const label = branch === 0 || !st.plans.length ? 'Your sandbox plan, all year' : `Your Q1–Q${branch}, then the sandbox plan`;
    st.addSandboxRun({ branch, plans, label });
    setLast((st.sandbox.at(-1)?.id ?? 0) + 1);
  };

  return (
    <div>
      <div className="screen-head">
        <div><div className="kicker">Sandbox · nothing here changes your run</div><h2>What if?</h2></div>
        <div className="btn-row"><button className="btn" onClick={() => st.goTo(st.plans.length >= 4 ? 'report' : 'results', st.plans.length)}>Back</button></div>
      </div>
      <p className="prose">Every clause is open. Pick where to branch from, write a plan, and the same RMs with the same luck will live through the rest of the year under it.</p>
      {st.plans.length > 0 && (
        <div className="seg" role="radiogroup" aria-label="Branch from" style={{ marginBottom: 'var(--s3)' }}>
          {[0, 1, 2, 3].filter((b) => b <= st.plans.length).map((b) => (
            <button key={b} role="radio" aria-checked={branch === b} onClick={() => setBranch(b)}>{b === 0 ? 'Whole year' : `After your Q${b}`}</button>
          ))}
        </div>
      )}
      <div className="plan-grid">
        <div className="sheet"><PlanDocument plan={plan} onChange={setPlan} quarter={4} allOpen idPrefix="sb" /></div>
        <aside className="summary-box">
          <h4>Sandbox plan</h4>
          {planSentences(plan).map((s, i) => <p key={i}>{s}</p>)}
          <div className="btn-row">
            <button className="btn primary" onClick={doRun}>Run the year</button>
            <button className="btn small" onClick={() => setPlan(sanitisePlan(REFERENCE_PLANS.statusQuo))}>Load status quo</button>
            <button className="btn small" onClick={() => setPlan(sanitisePlan(REFERENCE_PLANS.theoryInformed))}>Load theory-informed</button>
          </div>
        </aside>
      </div>

      <section className="sheet" style={{ marginTop: 'var(--s3)' }} aria-labelledby="sb-h">
        <h4 id="sb-h">Full-year true value</h4>
        <table className="ledger">
          <thead><tr><th scope="col">Plan</th><th scope="col">₹ lakh</th></tr></thead>
          <tbody>
            {yours !== null && st.plans.length >= 4 && <tr><td className="name"><strong>Your run</strong></td><td><strong>{yours.toFixed(1)}</strong></td></tr>}
            {st.sandbox.map((s) => {
              const v = run(st.seed, s.plans).results.at(-1)!.cumulativeTrueValue;
              return <tr key={s.id}><td className="name">#{s.id} {s.label}</td><td className={v < 0 ? 'red' : ''}>{v.toFixed(1)}</td></tr>;
            })}
            <tr className="pending"><td className="name">Status quo (reference)</td><td>{refs.sq.toFixed(1)}</td></tr>
            <tr className="pending"><td className="name">Theory-informed (reference)</td><td>{refs.th.toFixed(1)}</td></tr>
            <tr className="pending"><td className="name">No variable pay (reference)</td><td>{refs.zero.toFixed(1)}</td></tr>
          </tbody>
        </table>
        {st.sandbox.length > 0 && <button className="btn small ghost" onClick={st.clearSandbox}>Clear sandbox runs</button>}
      </section>

      {currentGame && (
        <section className="sheet" aria-labelledby="sbc-h">
          <h4 id="sbc-h">#{current!.id}: {current!.label} · {lakh(currentGame.results.at(-1)!.cumulativeTrueValue)}</h4>
          <MeasuredVsTrue game={currentGame} compare={st.plans.length ? { label: 'your run', game: st.game } : undefined} />
          <p className="tiny muted">Q{current!.branch + 1} real-profit: {lakh(fullCycle(currentGame)[current!.branch + 1] ?? 0)}.</p>
        </section>
      )}
    </div>
  );
}
