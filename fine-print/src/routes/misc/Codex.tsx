import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { PageHead } from '../../components/Page';
import { Icon } from '../../components/Icon';
import { CODEX } from '../../progress/codex';
import { useProfile } from '../../progress/profile';
import s from './misc.module.css';

/** 18 cards. Locked cards show how to find them, never the answer. */
export function Codex() {
  const have = useProfile((p) => p.codex);
  const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'center' }); }, [hash]);
  return (
    <div className={s.page}>
      <PageHead eyebrow="Codex" title={<><span className="num">{have.length}</span> of {CODEX.length} concepts</>} lede="Each card unlocks when the effect happens in your own run. You learn the name after you have seen the thing." />
      <div className={s.codex}>
        {CODEX.map((c) => {
          const on = have.includes(c.id);
          return (
            <article key={c.id} id={c.id} className={`${s.codexCard} ${on ? s.on : ''} ${hash === `#${c.id}` ? s.focus : ''}`} aria-label={on ? c.name : 'Locked card'}>
              <span className={s.codexIcon}><Icon name={on ? c.icon : 'lock'} size={26} /></span>
              {on ? (<><h3>{c.name}</h3><p>{c.plain}</p>{c.source && <p className={s.src}>{c.source}</p>}</>) : (<><h3 className="muted">Not yet discovered</h3><p className="muted">How to find it: {c.how}</p></>)}
            </article>
          );
        })}
      </div>
    </div>
  );
}
export default Codex;
