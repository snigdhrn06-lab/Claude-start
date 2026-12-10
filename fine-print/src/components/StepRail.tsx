import { Icon } from './Icon';
import s from './StepRail.module.css';

export const STEPS = ['Plan', 'Predict', 'Run', 'Reveal', 'Dig in'] as const;
export type Step = (typeof STEPS)[number];

/** The quarter loop. Completed steps are buttons (read-only review); future steps are dim. */
export function StepRail({ quarter, of, current, done, onGo }: { quarter: number; of: number; current: Step; done: Step[]; onGo?: (s: Step) => void }) {
  return (
    <nav className={s.rail} aria-label={`Quarter ${quarter} of ${of}`}>
      <span className={s.q}><span className="num">Quarter {quarter}</span><span className={s.of}> of {of}</span></span>
      <ol className={s.steps}>
        {STEPS.map((st, i) => {
          const isDone = done.includes(st) && st !== current;
          const isCur = st === current;
          const body = (<><span className={s.dot} aria-hidden="true">{isDone ? <Icon name="check" size={14} strokeWidth={2.5} /> : i + 1}</span><span className={s.label}>{st}</span></>);
          return (
            <li key={st} className={`${s.step} ${isCur ? s.cur : ''} ${isDone ? s.done : ''}`} aria-current={isCur ? 'step' : undefined}>
              {isDone && onGo ? <button type="button" onClick={() => onGo(st)} className={s.link}>{body}<span className="sr-only"> (done, review)</span></button> : <span className={s.link}>{body}</span>}
              {i < STEPS.length - 1 && <span className={s.bar} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
