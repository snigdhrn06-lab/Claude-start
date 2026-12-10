import { BREAKDOWN_LABELS } from '../../engine';
import { num } from '../format';

/** Why an RM chose what they chose: their utility, term by term (₹ lakh-equivalents). */
export function Waterfall({ breakdown, total }: { breakdown: Record<string, number>; total: number }) {
  const rows = Object.entries(breakdown).filter(([, v]) => Math.abs(v) >= 0.005).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const max = Math.max(0.5, ...rows.map(([, v]) => Math.abs(v)));
  const pos = (v: number) => 50 + (v / max) * 50;
  return (
    <div className="waterfall" role="table" aria-label="What this RM weighed up">
      {rows.map(([k, v]) => (
        <div className="row" role="row" key={k}>
          <span role="cell">{BREAKDOWN_LABELS[k as keyof typeof BREAKDOWN_LABELS] ?? k}</span>
          <span role="cell" className="bar" aria-hidden="true">
            <span className="axis0" style={{ left: '50%' }} />
            <span className={v >= 0 ? 'pos' : 'neg'} style={{ left: `${Math.min(50, pos(v))}%`, width: `${Math.abs(pos(v) - 50)}%` }} />
          </span>
          <span role="cell" className="v">{v > 0 ? '+' : ''}{num(v, 2)}</span>
        </div>
      ))}
      <div className="row" role="row" style={{ borderTop: '1.5px solid var(--ink)', marginTop: 4, paddingTop: 6 }}>
        <strong role="cell">Net, as the RM saw it</strong><span role="cell" /><strong role="cell" className="v">{num(total, 2)}</strong>
      </div>
    </div>
  );
}
