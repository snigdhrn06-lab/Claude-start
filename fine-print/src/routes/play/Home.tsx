import { Link, useNavigate } from 'react-router-dom';
import { CHAPTERS, istDate } from '../../engine';
import { useStore } from '../../state/store';
import { Skyline } from '../../components/Skyline';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import { useProfile, codexTotal, MAX_FREEZES } from '../../progress/profile';
import { chapterUnlocked, unlockHint } from '../../progress/gates';
import s from './Home.module.css';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Late shift' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
}

export function Home() {
  const nav = useNavigate();
  const plans = useStore((st) => st.plans.length);
  const started = useStore((st) => st.startedAt > 0 || st.plans.length > 0);
  const p = useProfile();
  const today = istDate();
  const dailyDone = !!p.daily[today];
  const first = !p.tutorialDone && !p.chapters[0];
  const nextCh = CHAPTERS.find((c) => c.n > 1 && chapterUnlocked(c.n, p) && !(p.chapters[c.n]?.stars));
  const primary = first ? { eyebrow: 'Start here · 3 minutes', title: 'First day', text: 'Two RMs, one dial. Learn the whole game in under three minutes.', label: 'Play the tutorial', to: '/play/tutorial' }
    : plans > 0 && plans < 4 ? { eyebrow: `Continue · Chapter 1`, title: 'The desk', text: `Quarter ${plans} is in. Quarter ${plans + 1} needs a plan.`, label: 'Continue the year', to: '/play/c/1' }
    : !p.chapters[1] ? { eyebrow: 'Next · Chapter 1', title: 'The desk', text: 'Six RMs, four quarters, one bonus plan. The full year.', label: started ? 'Continue the year' : 'Start the year', to: '/play/c/1' }
    : nextCh ? { eyebrow: `Next · Chapter ${nextCh.n}`, title: nextCh.title, text: nextCh.hook, label: `Play chapter ${nextCh.n}`, to: `/play/c/${nextCh.n}` }
    : { eyebrow: 'Today', title: 'Daily Desk', text: 'A new twist every day, the same for everyone.', label: dailyDone ? 'See today’s result' : 'Play today’s desk', to: '/daily' };

  return (
    <div className={s.home}>
      <section className={`${s.hero} stage`}>
        <Skyline height={260} />
        <div className={s.heroText}>
          <div className="eyebrow">Kaveri Bank · Bengaluru wealth desk</div>
          <h1 className={s.title}>{greeting()}, {p.displayName === 'Guest' ? 'boss' : p.displayName}.</h1>
          <p className={s.sub}>Your team reads every word of the bonus plan. Make them count.</p>
        </div>
      </section>

      <div className={s.grid}>
        <article className={`${s.card} ${s.continue}`}>
          <div className="eyebrow">{primary.eyebrow}</div>
          <h3>{primary.title}</h3>
          <p className="muted">{primary.text}</p>
          {primary.to === '/play/c/1' && <div className={s.progress} aria-label={`${plans} of 4 quarters played`}>{[1, 2, 3, 4].map((q) => <span key={q} className={q <= plans ? s.on : ''} />)}</div>}
          <div className={s.row}>
            <Button variant="primary" size="lg" iconRight="arrowRight" onClick={() => nav(primary.to)}>{primary.label}</Button>
            {first && <Button variant="text" onClick={() => nav('/play/c/1')}>Skip to the full year</Button>}
            {p.chapters[1] && <Button variant="text" onClick={() => nav('/play/recap')}>Season recap</Button>}
          </div>
        </article>

        <article className={`${s.card} ${s.daily}`}>
          <div className={s.cardHead}><Icon name="calendar" size={22} /><div className="eyebrow">Daily Desk · {today}</div></div>
          <h4>{dailyDone ? `Today: ${'★'.repeat(p.daily[today].stars)}${'☆'.repeat(3 - p.daily[today].stars)}` : 'A new twist every day'}</h4>
          <p className="muted">{dailyDone ? 'Come back tomorrow for a new scenario. Replays today are practice.' : 'Same scenario for everyone in India today. One scored try.'}</p>
          <Button variant={dailyDone ? 'secondary' : 'primary'} iconRight="arrowRight" onClick={() => nav('/daily')}>{dailyDone ? 'See today’s result' : 'Play today’s desk'}</Button>
        </article>

        <article className={s.card}>
          <div className={s.cardHead}><Icon name="flame" size={22} /><div className="eyebrow">Streak</div></div>
          <h4><span className="num">{p.streak}</span> {p.streak === 1 ? 'day' : 'days'}</h4>
          <p className="muted">Best {p.bestStreak}. Freezes {p.freezes}/{MAX_FREEZES}: you earn one for every 7-day streak. Missing a day is fine.</p>
        </article>

        <article className={s.card}>
          <div className={s.cardHead}><Icon name="book" size={22} /><div className="eyebrow">Codex</div></div>
          <h4><span className="num">{p.codex.length}</span> of {codexTotal} concepts</h4>
          <p className="muted">Discover them by breaking things.</p>
          <Button variant="text" iconRight="arrowRight" onClick={() => nav('/codex')}>Open the Codex</Button>
        </article>
      </div>

      <section aria-labelledby="ch-h" className={s.chapters}>
        <h2 id="ch-h" className={s.h2}>Chapters</h2>
        <ol className={s.chList}>
          {CHAPTERS.map((c) => {
            const open = chapterUnlocked(c.n, p);
            const st = p.chapters[c.n]?.stars ?? 0;
            const to = c.n === 0 ? '/play/tutorial' : `/play/c/${c.n}`;
            return (
              <li key={c.n}>
                <Link to={to} className={`${s.ch} ${open ? '' : s.locked}`} aria-disabled={!open} onClick={(e) => { if (!open) e.preventDefault(); }}>
                  <span className={s.chN}>{c.n}</span>
                  <span className={s.chBody}><b>{c.title}</b><span className="muted">{open ? c.hook : unlockHint(c.n)}</span></span>
                  <span className={s.chStars} aria-label={open ? `${st} of 3 stars` : 'Locked'}>{open ? [1, 2, 3].map((k) => <Icon key={k} name="star" size={16} className={k <= st ? s.starOn : ''} />) : <Icon name="lock" size={16} />}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
export default Home;
