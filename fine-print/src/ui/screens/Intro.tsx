import { useState } from 'react';
import { hasSavedRun, resetRun, useStore } from '../../state/store';

export function Intro() {
  const startNew = useStore((s) => s.startNew);
  const goTo = useStore((s) => s.goTo);
  const plans = useStore((s) => s.plans);
  const seed = useStore((s) => s.seed);
  const [confirm, setConfirm] = useState(false);
  const saved = hasSavedRun() || plans.length > 0;

  const resume = () => {
    const st = useStore.getState();
    if (st.plans.length === 0) goTo('briefing');
    else if (st.plans.length >= 4 && st.postmortem.step >= 4) goTo('report');
    else if (st.plans.length >= 4) goTo(st.floorDone[4] ? 'postmortem' : 'floor', 4);
    else goTo(st.floorDone[st.plans.length] ? 'results' : 'floor', st.plans.length);
  };

  return (
    <div className="intro">
      <div className="kicker">PromptEd 2026 · a teaching simulation</div>
      <h1>The Fine Print</h1>
      <p className="tagline">You write the bonus plan. Six people read every word of it.</p>
      <div className="dbl-rule" />
      <p className="lede">
        You run the Bengaluru wealth desk of Kaveri Bank. For four quarters you will write the plan that pays your six relationship managers, predict what they will do,
        and then see what they actually did: what the scorecard said, and what the bank really earned.
      </p>
      <p className="prose muted">About 40 minutes. No right answer is given away; the numbers come from a fixed economic model, so the same plan always produces the same year.</p>
      <div className="btn-row" style={{ marginTop: 'var(--s3)' }}>
        {saved ? (
          <>
            <button className="btn primary" onClick={resume}>Resume your run{plans.length ? ` (Q${plans.length} signed)` : ''}</button>
            <button className="btn" onClick={() => setConfirm(true)}>Start a new run</button>
          </>
        ) : (
          <button className="btn primary" onClick={() => startNew(seed)}>Begin</button>
        )}
      </div>
      {confirm && (
        <div className="sheet" role="alertdialog" aria-labelledby="confirm-new" style={{ marginTop: 'var(--s3)', maxWidth: 520 }}>
          <h3 id="confirm-new">Discard your current run?</h3>
          <p className="small">Your signed plans, interviews and reflection will be deleted from this browser.</p>
          <div className="btn-row">
            <button className="btn danger" onClick={() => { resetRun(); startNew(seed); }}>Discard and start again</button>
            <button className="btn" onClick={() => setConfirm(false)} autoFocus>Keep my run</button>
          </div>
        </div>
      )}
      <p className="fineprint">
        Kaveri Bank, its staff and its customers are fictional. The behaviour of the RMs is produced by a published-style model of effort choice (each RM picks the
        use of their time that is best for them under your plan), not by AI. AI, when available, only writes their words, and is checked against the model's numbers.
        Seed {seed}. Your run is saved in this browser only.
      </p>
    </div>
  );
}
