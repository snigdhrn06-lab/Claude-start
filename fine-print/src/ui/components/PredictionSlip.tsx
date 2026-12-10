import { type Metric } from '../../engine';
import { metricLabel } from '../../content/terms';
import type { Prediction } from '../../state/store';
import { firstName } from '../format';

interface Props { pred: Prediction; onChange: (p: Partial<Prediction>) => void; rms: { id: string; name: string }[]; metrics: Metric[]; quarter: number }

export function PredictionSlip({ pred, onChange, rms, metrics, quarter }: Props) {
  return (
    <div className="slip" aria-label="Prediction slip">
      <div className="kicker">Prediction slip · Q{quarter}</div>
      <p className="small muted">Commit before you sign. Your answers are scored against what happens.</p>
      <fieldset>
        <legend>1. Who will earn the biggest bonus?</legend>
        <div className="chip-row">
          {rms.map((r) => <button key={r.id} type="button" className="chip" aria-pressed={pred.topBonus === r.id} onClick={() => onChange({ topBonus: r.id })}>{firstName(r.name)}</button>)}
        </div>
      </fieldset>
      <fieldset>
        <legend>2. Will the desk's true value be higher or lower than last quarter?</legend>
        <div className="chip-row">
          {(['higher', 'lower'] as const).map((d) => <button key={d} type="button" className="chip" aria-pressed={pred.trueDir === d} onClick={() => onChange({ trueDir: d })}>{d === 'higher' ? 'Higher' : 'Lower'}</button>)}
        </div>
      </fieldset>
      <fieldset>
        <legend>3. Which measure will be gamed?</legend>
        <div className="chip-row">
          {metrics.map((m) => <button key={m} type="button" className="chip" aria-pressed={pred.gamed === m} onClick={() => onChange({ gamed: m })}>{metricLabel(m)}</button>)}
          <button type="button" className="chip" aria-pressed={pred.gamed === 'none'} onClick={() => onChange({ gamed: 'none' })}>None</button>
        </div>
      </fieldset>
    </div>
  );
}
