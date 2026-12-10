import { Link } from 'react-router-dom';
import { CHAPTERS } from '../../engine';
import { PageHead } from '../../components/Page';
import { Icon } from '../../components/Icon';
import { useProfile, codexTotal, MAX_INSIGHT, MAX_FREEZES } from '../../progress/profile';
import { levelFromXp, TITLES } from '../../progress/levels';
import { ACHIEVEMENTS } from '../../progress/achievements';
import { AccountPanel } from '../../lib/AccountPanel';
import s from './misc.module.css';

export function Profile() {
  const p = useProfile();
  const lv = levelFromXp(p.xp);
  const days = Object.entries(p.daily).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7);
  return (
    <div className={s.page}>
      <PageHead eyebrow="Profile" title={p.displayName === 'Guest' ? 'Guest player' : p.displayName} lede={`Level ${lv.level} · ${lv.title}`} right={<Link to="/settings">Edit name</Link>} />
      <section className={s.panel} aria-label="Experience">
        <div className={s.xpRow}><span className={s.lvl}>{lv.level}</span><div className={s.xpBar}><i style={{ width: `${(lv.into / lv.need) * 100}%` }} /></div><span className="num muted">{lv.into}/{lv.need} XP</span></div>
        <p className="muted">Titles: {TITLES.map((t, i) => <span key={t} className={i * 5 + 1 <= lv.level ? s.titleOn : ''}>{t}{i < TITLES.length - 1 ? ' → ' : ''}</span>)}</p>
      </section>
      <div className={s.stats}>
        <div className={s.stat}><Icon name="flame" /><b className="num">{p.streak}</b><span>day streak · best {p.bestStreak}</span></div>
        <div className={s.stat}><Icon name="shield" /><b className="num">{p.freezes}/{MAX_FREEZES}</b><span>streak freezes (earned)</span></div>
        <div className={s.stat}><Icon name="insight" /><b className="num">{p.insight}/{MAX_INSIGHT}</b><span>Insight tokens</span></div>
        <div className={s.stat}><Icon name="book" /><b className="num">{p.codex.length}/{codexTotal}</b><span>Codex cards</span></div>
        <div className={s.stat}><Icon name="play" /><b className="num">{p.plays}</b><span>quarters played</span></div>
      </div>
      <section className={s.panel} aria-labelledby="ch-h">
        <h3 id="ch-h">Chapters</h3>
        <ul className={s.list}>{CHAPTERS.map((c) => { const r = p.chapters[c.n]; return <li key={c.n}><span>{c.n} · {c.title}</span><span className="num">{r ? `${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)} · best ₹${r.best.toFixed(1)}L` : '–'}</span></li>; })}</ul>
      </section>
      {days.length > 0 && (
        <section className={s.panel} aria-labelledby="d-h"><h3 id="d-h">Recent Daily Desks</h3>
          <ul className={s.list}>{days.map(([d, r]) => <li key={d}><span className="num">{d}</span><span>{r.grid.split('\n')[0]} {'★'.repeat(r.stars)}</span></li>)}</ul>
        </section>
      )}
      <section className={s.panel} aria-labelledby="a-h">
        <h3 id="a-h">Achievements <span className="muted num">{p.achievements.length}/{ACHIEVEMENTS.length}</span></h3>
        <div className={s.badges}>
          {ACHIEVEMENTS.map((a) => { const on = p.achievements.includes(a.id); return (
            <div key={a.id} className={`${s.badge} ${on ? s.on : ''}`}><Icon name={on ? 'trophy' : 'lock'} size={20} /><b>{a.name}</b><span>{a.text}</span></div>
          ); })}
        </div>
      </section>
      <AccountPanel />
    </div>
  );
}
export default Profile;
