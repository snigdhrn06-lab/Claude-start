import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { istDate } from '../../engine';
import { PageHead } from '../../components/Page';
import { useProfile } from '../../progress/profile';
import { backendEnabled, dailyBoard, type BoardRow } from '../../lib/backend';
import s from './misc.module.css';

/** Display names only. With no backend configured, shows your own results and says so plainly. */
export function Leaderboard() {
  const date = istDate();
  const p = useProfile();
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  useEffect(() => { if (backendEnabled) dailyBoard(date).then(setRows); }, [date]);
  const mine = p.daily[date];
  return (
    <div className={s.page}>
      <PageHead eyebrow="Leaderboard" title={`Daily Desk · ${date}`} lede="Scores are verified: the server re-runs your plan through the same engine." />
      <section className={s.panel}>
        {!backendEnabled && <p className="muted">The global board needs accounts, which aren’t switched on for this copy of the game. Here is your own result.</p>}
        {rows && rows.length > 0 ? (
          <ol className={s.board}>{rows.map((r, i) => <li key={i}><span className="num">{i + 1}</span><span>{r.display_name}</span><span className="num">{'★'.repeat(r.stars)}</span><b className={`num ${r.value >= 0 ? 'real' : 'leak'}`}>₹{r.value.toFixed(1)}L</b></li>)}</ol>
        ) : mine ? (
          <ol className={s.board}><li><span className="num">–</span><span>{p.displayName}</span><span className="num">{'★'.repeat(mine.stars)}</span><b className={`num ${mine.value >= 0 ? 'real' : 'leak'}`}>₹{mine.value.toFixed(1)}L</b></li></ol>
        ) : <p>No score yet today. <Link to="/daily">Play the Daily Desk</Link>.</p>}
      </section>
      <section className={s.panel} aria-labelledby="pb-h">
        <h3 id="pb-h">Your personal bests</h3>
        <ul className={s.list}>{Object.entries(p.chapters).sort().map(([k, v]) => <li key={k}><span>Chapter {k}</span><span className="num">{'★'.repeat(v.stars)} · ₹{v.best.toFixed(1)}L</span></li>)}</ul>
      </section>
    </div>
  );
}
export default Leaderboard;
