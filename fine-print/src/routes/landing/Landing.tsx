import { Link } from 'react-router-dom';
import { Wordmark } from '../../components/Wordmark';
import { Skyline } from '../../components/Skyline';
import s from './Landing.module.css';

/** Phase A hero. The scroll story, feature blocks and educator strip arrive in Phase F. */
export function Landing() {
  return (
    <div className={`${s.page} stage`}>
      <header className={s.nav}>
        <Wordmark size={26} />
        <nav className={s.links}><Link to="/help">How it works</Link><Link to="/educators">For educators</Link><Link className={s.navCta} to="/play">Play</Link></nav>
      </header>
      <section className={s.hero}>
        <div className={s.copy}>
          <h1 className={s.h1}>Your team reads<br />the fine print.</h1>
          <p className={s.sub}>Write a bonus plan. Watch six very clever employees game it.</p>
          <div className={s.ctas}>
            <Link to="/play/tutorial" className={s.cta}>Play free · 3 min</Link>
            <Link to="/play" className={s.ghostCta}>I’ve played before</Link>
          </div>
          <p className={s.note}>No sign-up. Works offline. Set in a fictional Bengaluru bank.</p>
        </div>
        <div className={s.scene}><Skyline height={300} seed={11} /><div className={s.vignette} /></div>
      </section>
    </div>
  );
}
