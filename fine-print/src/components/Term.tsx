import { useId, useState, type ReactNode } from 'react';
import { TERMS, type TermId } from '../content/terms';
import s from './Term.module.css';

/** A plain-language term with a hover/focus card carrying the technical name and meaning. */
export function Term({ id, children, extra }: { id: TermId; children?: ReactNode; extra?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const tid = useId();
  const t = TERMS[id];
  return (
    <span className={s.term} tabIndex={0} aria-describedby={open ? tid : undefined}
      onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      {children ?? t.label}
      {open && (
        <span role="tooltip" id={tid} className={s.card}>
          <span className={s.title}>{t.label}{'tech' in t && t.tech ? <span className={s.tech}> · {t.tech}</span> : null}</span>
          <span>{t.card}</span>
          {extra && <span className={s.extra}>{extra}</span>}
        </span>
      )}
    </span>
  );
}
