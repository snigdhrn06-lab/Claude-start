import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Wordmark } from '../../components/Wordmark';
import { Skyline } from '../../components/Skyline';
import { Icon } from '../../components/Icon';
import { Avatar } from '../../game/Avatar';
import { reducedMotion } from '../../lib/settings';
import s from './Landing.module.css';

const TEAM = [
  { id: 'ananya', name: 'Ananya', note: 'Fastest closer on the floor. Knows the scheme better than HR does.' },
  { id: 'rohan', name: 'Rohan', note: 'Clients ask for him by name.' },
  { id: 'farah', name: 'Farah', note: 'Wants your job in three years.' },
  { id: 'vikram', name: 'Vikram', note: 'Reliable when watched.' },
  { id: 'meera', name: 'Meera', note: 'Won’t sell what a client doesn’t need.' },
  { id: 'joseph', name: 'Joseph', note: 'First to help a colleague.' },
];

/** Landing: hero, then a five-beat scroll story. Lenis and SplitText load only here, only with full motion. */
export function Landing() {
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = 'The Fine Print · Design the bonus. Watch it get gamed.';
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
    if (reducedMotion() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add(s.in)); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add(s.in); io.unobserve(e.target); } }), { threshold: 0.2 });
    els.forEach((e) => io.observe(e));
    let lenis: { raf: (t: number) => void; destroy: () => void } | null = null;
    let raf = 0;
    import('lenis').then(({ default: Lenis }) => {
      lenis = new Lenis({ lerp: 0.12 });
      const loop = (t: number) => { lenis?.raf(t); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    }).catch(() => {});
    let split: { revert: () => void } | null = null;
    Promise.all([import('gsap'), import('gsap/SplitText')]).then(([{ gsap }, { SplitText }]) => {
      if (!h1.current) return;
      gsap.registerPlugin(SplitText);
      const st = new SplitText(h1.current, { type: 'words', aria: 'auto' });
      split = st;
      gsap.from(st.words, { yPercent: 60, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06 });
    }).catch(() => {});
    return () => { io.disconnect(); cancelAnimationFrame(raf); lenis?.destroy(); split?.revert(); };
  }, []);

  return (
    <div className={`${s.page} stage`}>
      <a href="#story" className="sr-only">Skip to how it works</a>
      <header className={s.nav}>
        <Wordmark size={26} />
        <nav className={s.links} aria-label="Site"><a href="#story">How it works</a><Link to="/educators">For educators</Link><Link className={s.navCta} to="/play">Play</Link></nav>
      </header>
      <main>
        <section className={s.hero}>
          <div className={s.copy}>
            <h1 ref={h1} className={s.h1}>Your team reads the fine print.</h1>
            <p className={s.sub}>Write a bonus plan. Watch six very clever employees game it.</p>
            <div className={s.ctas}>
              <Link to="/play/tutorial" className={s.cta}>Play free · 3 min</Link>
              <Link to="/play" className={s.ghostCta}>I’ve played before</Link>
            </div>
            <p className={s.note}>No sign-up. Works offline. Set in a fictional Bengaluru bank.</p>
          </div>
          <div className={s.scene}><Skyline height={300} seed={11} /></div>
        </section>

        <section id="story" className={s.story}>
          <article className={s.beat} data-reveal>
            <span className={s.num}>01</span>
            <div><h2>Write the plan.</h2><p>Decide how much of pay is bonus and what it pays for: sales, new accounts, happy customers, policies that stick. Add rules if you dare.</p></div>
            <blockquote className={s.plan}>“50% of pay is bonus. It pays 60% on sales and 40% on new accounts. It stops at 200% of target.”</blockquote>
          </article>
          <article className={s.beat} data-reveal>
            <span className={s.num}>02</span>
            <div><h2>They read every word.</h2><p>Six relationship managers, each with their own reasons. None of them is a villain. All of them can do arithmetic.</p></div>
            <ul className={s.team}>{TEAM.map((t) => <li key={t.id}><Avatar id={t.id} name={t.name} size={64} state="idle" title="" /><b>{t.name}</b><span>{t.note}</span></li>)}</ul>
          </article>
          <article className={s.beat} data-reveal>
            <span className={s.num}>03</span>
            <div><h2>Watch it get gamed.</h2><p>Thirteen weeks in a few seconds. Marigold coins are real sales. Ghosts are empty accounts that still count. Coral paper planes are mis-sold policies, and they fly back as complaints.</p></div>
            <div className={s.icons} aria-hidden="true"><span className={s.coin}><Icon name="coin" size={44} /></span><span className={s.ghost}><Icon name="ghost" size={44} /></span><span className={s.plane}><Icon name="plane" size={44} /></span><span className={s.heart}><Icon name="heart" size={44} /></span></div>
          </article>
          <article className={s.beat} data-reveal>
            <span className={s.num}>04</span>
            <div><h2>See what it really cost.</h2><p>The scoreboard shows what you paid. Real profit shows what each person was worth to the bank, including the bills that arrive later.</p></div>
            <div className={s.split} role="img" aria-label="Example: Ananya and Vikram both earn ₹3.0L bonus; Ananya is worth −₹5.3L and Vikram −₹7.3L to the bank.">
              <div><span>Ananya</span><i className={s.money} style={{ width: '90%' }} /><b>₹3.0L</b><i className={s.leak} style={{ width: '58%' }} /><b className="leak">−₹5.3L</b></div>
              <div><span>Vikram</span><i className={s.money} style={{ width: '90%' }} /><b>₹3.0L</b><i className={s.leak} style={{ width: '80%' }} /><b className="leak">−₹7.3L</b></div>
            </div>
          </article>
          <article className={s.beat} data-reveal>
            <span className={s.num}>05</span>
            <div><h2>Learn the names after you see the thing.</h2><p>Goodhart’s law. The ratchet effect. Free-riding. Eighteen Codex cards, each unlocked only when it happens in your own run.</p></div>
            <div className={s.cards} aria-hidden="true"><span>Goodhart’s law</span><span>Displacement</span><span>The ratchet effect</span></div>
          </article>
        </section>

        <section className={s.final} data-reveal>
          <h2>Three minutes to your first quarter.</h2>
          <Link to="/play/tutorial" className={s.cta}>Play free · 3 min</Link>
          <p className={s.note}>Teaching a class? <Link to="/educators">Lesson plan and educator mode</Link>.</p>
        </section>
      </main>
      <footer className={s.footer}>
        <Wordmark size={18} />
        <nav aria-label="Footer"><Link to="/help">Help</Link><Link to="/educators">Educators</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav>
        <p>A teaching simulation. Kaveri Bank and everyone in it are fictional.</p>
      </footer>
    </div>
  );
}
