import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CONCEPTS, fullCycleByOrigin, totalTrueValue } from '../../engine';
import { useStore } from '../../state/store';
import { recapNote, type RecapFacts } from '../../ai/client';
import type { TextLine } from '../../state/store';
import { Avatar, firstName } from '../../game/Avatar';
import { lakh, signedLakh } from '../../game/describe';
import { useAIAvailable } from '../../game/useAI';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import { yearStars } from '../game/LegacyGame';
import s from './Recap.module.css';

const STATUS_QUO = -37.1;

/** Your year as slides. Arrow keys, swipe or tap; nothing auto-advances. */
export function Recap() {
  const game = useStore((st) => st.game);
  const aiOn = useAIAvailable();
  const [i, setI] = useState(0);
  const [note, setNote] = useState<TextLine | null>(null);
  const data = useMemo(() => {
    const r = game.results;
    if (r.length < 4) return null;
    const total = Math.round(totalTrueValue(r) * 10) / 10;
    const byQ = fullCycleByOrigin(game.ledger);
    const quarters = [1, 2, 3, 4].map((q) => Math.round((byQ[q] ?? 0) * 10) / 10);
    const per = new Map<string, { id: string; name: string; v: number; ghosts: number; mis: number; bonus: number }>();
    for (const q of r) for (const rm of q.rms) {
      const e = per.get(rm.rmId) ?? { id: rm.rmId, name: rm.name, v: 0, ghosts: 0, mis: 0, bonus: 0 };
      e.v += rm.trueValueOrigin; e.ghosts += rm.ghostAccounts; e.mis += rm.unsuitable; e.bonus += rm.bonus;
      per.set(rm.rmId, e);
    }
    const list = [...per.values()];
    const mvp = [...list].sort((a, b) => b.v - a.v)[0];
    const gamer = [...list].sort((a, b) => (b.ghosts / 10 + b.mis) - (a.ghosts / 10 + a.mis))[0];
    const concepts = game.concepts.map((c) => CONCEPTS[c].name);
    const inspection = r[2]?.desk.inspection;
    const resigned = r.flatMap((q) => q.rms.filter((x) => x.resigned).map((x) => x.name));
    return { total, quarters, mvp, gamer, concepts, inspection, resigned, stars: yearStars(total) };
  }, [game]);

  useEffect(() => {
    if (!data || note) return;
    const f: RecapFacts = { total: data.total, quarters: data.quarters, mvp: firstName(data.mvp.name), gamer: firstName(data.gamer.name),
      gamerHow: data.gamer.ghosts > data.gamer.mis * 3 ? 'empty accounts counted as wins' : 'hard-selling paid better than advice', concepts: data.concepts };
    recapNote(f, aiOn).then(setNote);
  }, [data, aiOn, note]);

  const n = 6;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') setI((x) => Math.min(n - 1, x + 1)); if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1)); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  if (!data) return <Navigate to="/play/c/1" replace />;
  const max = Math.max(1, ...data.quarters.map(Math.abs));

  const slides = [
    <div key="a" className={s.slide}><div className="eyebrow">Your year at Kaveri Bank</div><h2 className={s.big}>{lakh(data.total)}</h2><p className={s.lede}>real profit to the bank over four quarters. The plan you inherited would have made {lakh(STATUS_QUO)}: you were <b className={data.total - STATUS_QUO >= 0 ? 'real' : 'leak'}>{signedLakh(data.total - STATUS_QUO)}</b> better.</p></div>,
    <div key="b" className={s.slide}><div className="eyebrow">Quarter by quarter</div><h2 className={s.mid}>Real profit from each quarter’s work</h2><div className={s.qbars}>{data.quarters.map((v, q) => <div key={q} className={s.qbar}><span className={`${s.qfill} ${v >= 0 ? s.pos : s.neg}`} style={{ height: `${(Math.abs(v) / max) * 100}%` }} /><b className="num">{lakh(v)}</b><span>Q{q + 1}</span></div>)}</div></div>,
    <div key="c" className={s.slide}><div className="eyebrow">Your MVP</div><Avatar id={data.mvp.id} name={data.mvp.name} size={140} state="celebrating" /><h2 className={s.mid}>{data.mvp.name}</h2><p className={s.lede}>earned the bank <b className="real num">{lakh(data.mvp.v)}</b> over the year, on <span className="num">{lakh(data.mvp.bonus)}</span> of bonus.</p></div>,
    <div key="d" className={s.slide}><div className="eyebrow">Most creative reading of the plan</div><Avatar id={data.gamer.id} name={data.gamer.name} size={140} state="sheepish" /><h2 className={s.mid}>{data.gamer.name}</h2><p className={s.lede}><span className="num">{Math.round(data.gamer.ghosts)}</span> ghost accounts and <span className="num leak">{lakh(data.gamer.mis)}</span> of mis-sold policies. Not dishonest: they did exactly what the plan paid for.</p></div>,
    <div key="e" className={s.slide}><div className="eyebrow">What the desk taught you</div><h2 className={s.mid}>{data.concepts.length} ideas, learned the hard way</h2><ul className={s.concepts}>{data.concepts.map((c) => <li key={c}><Icon name="book" size={18} /> {c}</li>)}</ul>{data.inspection && <p className={s.lede}>The regulator fined the desk <b className="leak num">{lakh(-data.inspection.penalty)}</b>.</p>}{data.resigned.length > 0 && <p className={s.lede}>{data.resigned.join(', ')} walked out.</p>}</div>,
    <div key="f" className={s.slide}><div className="eyebrow">Chapter 1 complete</div><div className={s.stars}>{[1, 2, 3].map((k) => <span key={k} className={k <= data.stars ? s.on : ''}><Icon name="star" size={44} /></span>)}</div>{note && <blockquote className={s.note}><p className="voice">“{note.text}”</p><span className={note.source === 'ai' ? 'tag-ai' : 'tag-scripted'}>{note.source === 'ai' ? 'AI' : 'Scripted'}</span></blockquote>}<div className={s.actions}><Link to="/play/c/2" className={s.cta}>Next: Chapter 2</Link><Link to="/play/c/1" className={s.text}>Back to the report</Link></div></div>,
  ];

  return (
    <div className={`${s.recap} stage`} onClick={(e) => { const x = e.clientX / window.innerWidth; if ((e.target as HTMLElement).closest('a,button')) return; setI((v) => (x > 0.33 ? Math.min(n - 1, v + 1) : Math.max(0, v - 1))); }}>
      <div className={s.progress} aria-hidden="true">{slides.map((_, k) => <i key={k} className={k <= i ? s.done : ''} />)}</div>
      <div className={s.frame} aria-live="polite" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`}>{slides[i]}</div>
      <div className={s.nav}>
        <Button variant="text" icon="arrowLeft" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>Back</Button>
        <span className="num muted">{i + 1} / {n}</span>
        <Button variant="secondary" iconRight="arrowRight" onClick={() => setI(Math.min(n - 1, i + 1))} disabled={i === n - 1}>Next</Button>
      </div>
    </div>
  );
}
export default Recap;
