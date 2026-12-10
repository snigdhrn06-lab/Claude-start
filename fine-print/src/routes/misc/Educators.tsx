import { Link } from 'react-router-dom';
import { PageHead } from '../../components/Page';
import { Switch } from '../../components/Switch';
import { CODEX } from '../../progress/codex';
import { useProfile } from '../../progress/profile';
import s from './misc.module.css';

export function Educators() {
  const educator = useProfile((p) => p.educator);
  const patch = useProfile((p) => p.patch);
  return (
    <div className={s.page}>
      <PageHead eyebrow="For educators" title="Teach incentive design by letting students break it" lede="Built for MBA and undergraduate courses in organisational behaviour, HR, managerial economics and banking. Free, no sign-up, works offline once loaded." />
      <section className={s.panel}>
        <h3>A 50-minute lesson</h3>
        <ol className={s.steps}>
          <li><b>0–5 min.</b> Everyone plays the tutorial (<Link to="/play/tutorial">Chapter 0</Link>). Ask: who earned the top bonus, and who was worth the most?</li>
          <li><b>5–25 min.</b> Pairs play <Link to="/play/c/2">Chapter 2</Link> and <Link to="/play/c/3">Chapter 3</Link>. Each pair must predict before every run.</li>
          <li><b>25–40 min.</b> Debrief using the Codex cards they unlocked: multitasking, displacement, delayed costs, monitoring versus incentives.</li>
          <li><b>40–50 min.</b> Exit ticket: “Name one clause you would add to a real sales plan, and what it would cost.”</li>
        </ol>
        <p className="muted">For a longer session, assign <Link to="/play/c/1">Chapter 1</Link> (the full year, about 25 minutes) as homework. It ends with a guided post-mortem and a reflection that gets formative feedback, plus JSON/CSV export.</p>
      </section>
      <section className={s.panel}>
        <h3>Educator mode</h3>
        <Switch label="Open every chapter on this device" checked={educator} onChange={(v) => patch({ educator: v })} />
        <p className="muted">Useful for demos on a projector. Students’ own devices keep normal progression.</p>
      </section>
      <section className={s.panel}>
        <h3>Discussion questions</h3>
        <ul className={s.steps}>
          <li>Why did the RM with the top bonus do the least for the bank? Was that RM dishonest?</li>
          <li>The funded-only rule removed ghost accounts. Why did real profit fall anyway?</li>
          <li>When should a firm pay less bonus, not a smarter bonus?</li>
          <li>Which costs did the scoreboard not see until later? How would you design for them in a real bank?</li>
        </ul>
      </section>
      <section className={s.panel}>
        <h3>The theory behind the Codex</h3>
        <ul className={s.list}>{CODEX.filter((c) => c.source).map((c) => <li key={c.id}><span>{c.name}</span><span className="muted">{c.source}</span></li>)}</ul>
        <p className="muted">The simulation is deterministic: the same plan always produces the same result, so classes can compare plans fairly. Engine details and calibration tests are in the open-source repository.</p>
      </section>
    </div>
  );
}
export default Educators;
