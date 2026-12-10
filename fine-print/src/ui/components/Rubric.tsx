import type { Feedback } from '../../state/store';

export function Rubric({ feedback }: { feedback: Feedback }) {
  const total = feedback.criteria.reduce((s, c) => s + c.score, 0);
  return (
    <div className="rubric" aria-label="Feedback on your reflection">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
        <h4 style={{ margin: 0 }}>Feedback · {total} of 12</h4>
        <span className={`label-chip ${feedback.source}`}>{feedback.source === 'ai' ? 'AI' : 'Scripted checklist'}</span>
      </div>
      {feedback.criteria.map((c) => (
        <div className="crit" key={c.id}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <strong>{c.label}</strong>
            <span className="dots" aria-label={`${c.score} of 3`}>{'●'.repeat(c.score)}<span className="pending-text">{'○'.repeat(3 - c.score)}</span></span>
          </div>
          {c.quote && <blockquote>“{c.quote}”</blockquote>}
          <p className="small" style={{ margin: 0 }}>{c.feedback}</p>
        </div>
      ))}
      <p className="small" style={{ marginTop: 8 }}>{feedback.overall}</p>
    </div>
  );
}
