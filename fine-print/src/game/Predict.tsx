import { METRICS, type Scenario, type GameState } from '../engine';
import { metricLabel } from '../content/terms';
import { Avatar, firstName } from './Avatar';
import type { QPrediction } from './session';
import s from './game.module.css';

/** Three quick bets. Scored at the reveal as IOU chips. The tutorial asks only the first. */
export function Predict({ scenario, state, value, onChange, short }: { scenario: Scenario; state: GameState; value: QPrediction; onChange: (p: Partial<QPrediction>) => void; short?: boolean }) {
  const rms = state.rms.map((r) => r.persona).filter((p) => !scenario.focus || !short || scenario.focus.includes(p.id));
  return (
    <div className={s.predict}>
      <fieldset className={s.q}>
        <legend><span className={s.qn}>1</span> Who will take home the biggest bonus?</legend>
        <div className={s.pickRms}>
          {rms.map((p) => (
            <button key={p.id} type="button" className={s.pickRm} aria-pressed={value.topBonus === p.id} onClick={() => onChange({ topBonus: p.id })}>
              <Avatar id={p.id} name={p.name} size={short ? 72 : 52} state={value.topBonus === p.id ? 'celebrating' : 'idle'} title="" />
              <span>{firstName(p.name)}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {!short && (
        <>
          <fieldset className={s.q}>
            <legend><span className={s.qn}>2</span> Will real profit beat the plan you were handed?</legend>
            <div className={s.chips}>
              <button type="button" className={s.chip} aria-pressed={value.dir === 'up'} onClick={() => onChange({ dir: 'up' })}>Yes, better</button>
              <button type="button" className={s.chip} aria-pressed={value.dir === 'down'} onClick={() => onChange({ dir: 'down' })}>No, worse</button>
            </div>
          </fieldset>
          <fieldset className={s.q}>
            <legend><span className={s.qn}>3</span> Which measure gets gamed?</legend>
            <div className={s.chips}>
              {METRICS.filter((m) => scenario.metrics.includes(m)).map((m) => <button key={m} type="button" className={s.chip} aria-pressed={value.gamed === m} onClick={() => onChange({ gamed: m })}>{metricLabel(m)}</button>)}
              <button type="button" className={s.chip} aria-pressed={value.gamed === 'none'} onClick={() => onChange({ gamed: 'none' })}>Nothing</button>
            </div>
          </fieldset>
        </>
      )}
    </div>
  );
}
