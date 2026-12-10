import { useEffect, useState } from 'react';
import { useStore } from '../../state/store';
import { coachQuestion, coachResponse, reflectionFeedback } from '../../ai/client';
import { MeasuredVsTrue } from '../components/MeasuredVsTrue';
import { Rubric } from '../components/Rubric';
import { lakh } from '../format';

export function PostMortem() {
  const st = useStore();
  const pm = st.postmortem;
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const total = st.game.results.at(-1)?.cumulativeTrueValue ?? 0;

  useEffect(() => {
    if (pm.step > 2 || pm.questions[pm.step] || !st.ai.checked || useStore.getState().pending[`coach${pm.step}`]) return;
    st.setPending(`coach${pm.step}`, true);
    coachQuestion(st.game, pm.step, pm.answers, st.ai.available).then((qq) => {
      const qs = [...useStore.getState().postmortem.questions];
      qs[pm.step] = qq;
      st.setPostMortem({ questions: qs });
      st.setPending(`coach${pm.step}`, false);
    });
  }, [pm.step, pm.questions, pm.answers, st]);

  const submitAnswer = async () => {
    if (!draft.trim() || busy) return;
    setBusy(true);
    const q = pm.questions[pm.step];
    const resp = await coachResponse(st.game, pm.step, q?.text ?? '', draft.trim(), st.ai.available);
    const answers = [...pm.answers]; answers[pm.step] = draft.trim();
    const responses = [...pm.responses]; responses[pm.step] = resp;
    st.setPostMortem({ answers, responses });
    setDraft('');
    setBusy(false);
  };

  const submitReflection = async () => {
    if (pm.reflection.trim().split(/\s+/).length < 40 || busy) return;
    setBusy(true);
    const fb = await reflectionFeedback(st.game, pm.reflection, st.ai.available);
    st.setPostMortem({ feedback: fb, step: 4 });
    setBusy(false);
  };

  const words = pm.reflection.trim() ? pm.reflection.trim().split(/\s+/).length : 0;

  return (
    <div>
      <div className="screen-head">
        <div><div className="kicker">Year end · Post-mortem</div><h2>What did your plan actually pay for?</h2></div>
        <button className="btn ghost" onClick={() => st.goTo('results', 4)}>Q4 results</button>
      </div>
      <p className="lede">The year closed at <strong className={`mono ${total < 0 ? 'red' : 'green'}`}>{lakh(total)}</strong> of true value to the bank, after every pending cost was booked.</p>
      <section className="sheet" style={{ maxWidth: 820 }}><MeasuredVsTrue game={st.game} /></section>

      <section className="sheet" style={{ maxWidth: 820 }} aria-labelledby="coach-h">
        <h4 id="coach-h">Three questions from your coach</h4>
        <p className="small muted">The coach asks; it does not tell you the answer.</p>
        <ol className="transcript" style={{ listStyle: 'decimal', paddingLeft: 20 }}>
          {[0, 1, 2].filter((i) => i <= Math.min(pm.step, 2)).map((i) => (
            <li key={i}>
              <div className="a">{pm.questions[i]?.text ?? <span className="muted">Thinking…</span>} {pm.questions[i] && <span className={`label-chip ${pm.questions[i].source}`}>{pm.questions[i].source === 'ai' ? 'AI' : 'Scripted'}</span>}</div>
              {pm.answers[i] && <div className="small" style={{ marginTop: 8 }}><strong>You:</strong> {pm.answers[i]}</div>}
              {pm.responses[i] && <div className="small" style={{ marginTop: 6, fontStyle: 'italic' }}>Coach: {pm.responses[i].text} <span className={`label-chip ${pm.responses[i].source}`}>{pm.responses[i].source === 'ai' ? 'AI' : 'Scripted'}</span></div>}
            </li>
          ))}
        </ol>
        {pm.step <= 2 && pm.questions[pm.step] && !pm.answers[pm.step] && (
          <form onSubmit={(e) => { e.preventDefault(); submitAnswer(); }}>
            <label htmlFor="pm-answer" className="small">Your answer</label>
            <textarea id="pm-answer" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1200} />
            <div className="btn-row" style={{ marginTop: 8 }}><button className="btn primary" type="submit" disabled={!draft.trim() || busy}>{busy ? 'Reading…' : 'Answer'}</button></div>
          </form>
        )}
        {pm.step <= 2 && pm.answers[pm.step] && (
          <div className="btn-row"><button className="btn primary" onClick={() => st.setPostMortem({ step: pm.step + 1 })}>{pm.step < 2 ? 'Next question' : 'Write your reflection'}</button></div>
        )}
      </section>

      {pm.step >= 3 && (
        <section className="sheet" style={{ maxWidth: 820 }} aria-labelledby="refl-h">
          <h4 id="refl-h">Your reflection</h4>
          <p className="small">In about 150 to 300 words: what did your plan reward that the bank did not want? Which clause caused it? What evidence from your run shows it? What would you change, and what would that change cost?</p>
          <textarea id="refl" aria-labelledby="refl-h" value={pm.reflection} onChange={(e) => st.setPostMortem({ reflection: e.target.value })} disabled={pm.step >= 4} style={{ minHeight: 220 }} maxLength={4000} />
          <div className="tiny muted" aria-live="polite">{words} words{words < 40 ? ' · at least 40 to submit' : ''}</div>
          {pm.step === 3 && <div className="btn-row" style={{ marginTop: 8 }}><button className="btn primary" disabled={words < 40 || busy} onClick={submitReflection}>{busy ? 'Marking…' : 'Submit for feedback'}</button></div>}
          {pm.feedback && <div style={{ marginTop: 'var(--s3)' }}><Rubric feedback={pm.feedback} /></div>}
          {pm.step >= 4 && (
            <div className="btn-row" style={{ marginTop: 'var(--s3)' }}>
              <button className="btn primary" onClick={() => st.goTo('report')}>Open your report</button>
              <button className="btn" onClick={() => st.goTo('sandbox')}>Try other plans in the sandbox</button>
              <button className="btn ghost" onClick={() => st.setPostMortem({ step: 3, feedback: null })}>Revise and resubmit</button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
