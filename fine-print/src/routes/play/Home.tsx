import { useNavigate } from 'react-router-dom';
import { useStore } from '../../state/store';
import { Skyline } from '../../components/Skyline';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import { useProfile } from '../../progress/profile';
import s from './Home.module.css';

function recap(plans: number, screen: string): string {
  if (plans === 0) return 'Six RMs, four quarters, one bonus plan. Your move.';
  if (plans >= 4) return 'The year is closed. Read your recap, or play it again with a different plan.';
  return screen === 'floor' ? `Quarter ${plans} is running.` : `Quarter ${plans} is in. Quarter ${plans + 1} needs a plan.`;
}

export function Home() {
  const nav = useNavigate();
  const plans = useStore((st) => st.plans.length);
  const screen = useStore((st) => st.screen);
  const started = useStore((st) => st.startedAt > 0 || st.plans.length > 0);
  const name = useProfile((p) => p.displayName);
  return (
    <div className={s.home}>
      <section className={`${s.hero} stage`}>
        <Skyline height={260} />
        <div className={s.vignette} aria-hidden="true" />
        <div className={s.heroText}>
          <div className="eyebrow">Kaveri Bank · Bengaluru wealth desk</div>
          <h1 className={s.title}>Evening, {name === 'Guest' ? 'boss' : name}.</h1>
          <p className={s.sub}>Your team reads every word of the bonus plan. Make them count.</p>
        </div>
      </section>

      <div className={s.grid}>
        <article className={`${s.card} ${s.continue}`}>
          <div className="eyebrow">{started ? 'Continue' : 'Start here'} · Chapter 1</div>
          <h3>The desk</h3>
          <p className="muted">{recap(plans, screen)}</p>
          <div className={s.progress} aria-label={`${plans} of 4 quarters played`}>
            {[1, 2, 3, 4].map((q) => <span key={q} className={q <= plans ? s.on : ''} />)}
          </div>
          <div className={s.row}>
            <Button variant="primary" size="lg" iconRight="arrowRight" onClick={() => nav('/play/c/1')}>{started ? 'Continue' : 'Start chapter 1'}</Button>
            <Button variant="text" onClick={() => nav('/play/tutorial')}>Play the 3-minute tutorial</Button>
          </div>
        </article>

        <article className={`${s.card} ${s.daily}`}>
          <div className={s.cardHead}><Icon name="calendar" size={22} /><div className="eyebrow">Daily Desk</div></div>
          <h4>A new twist every day</h4>
          <p className="muted">Same scenario for everyone. One scored try. Opens in a later update.</p>
          <span className={s.soon}><Icon name="lock" size={16} />Coming soon</span>
        </article>

        <article className={s.card}>
          <div className={s.cardHead}><Icon name="book" size={22} /><div className="eyebrow">Codex</div></div>
          <h4><span className="num">0</span> of 18 concepts</h4>
          <p className="muted">Discover them by breaking things.</p>
          <Button variant="text" iconRight="arrowRight" onClick={() => nav('/codex')}>Open the Codex</Button>
        </article>

        <article className={s.card}>
          <div className={s.cardHead}><Icon name="flame" size={22} /><div className="eyebrow">Streak</div></div>
          <h4>Play a quarter a day</h4>
          <p className="muted">Streaks and freezes arrive with the Daily Desk.</p>
        </article>
      </div>
    </div>
  );
}
