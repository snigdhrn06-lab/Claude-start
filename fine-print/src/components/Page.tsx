import type { ReactNode } from 'react';
import s from './Page.module.css';

export function PageHead({ eyebrow, title, lede, right }: { eyebrow?: string; title: ReactNode; lede?: ReactNode; right?: ReactNode }) {
  return (
    <header className={s.head}>
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2 className={s.title}>{title}</h2>
        {lede && <p className={s.lede}>{lede}</p>}
      </div>
      {right && <div className={s.right}>{right}</div>}
    </header>
  );
}

export function Panel({ children, className = '', as: Tag = 'section', ...rest }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article'; [k: string]: unknown }) {
  return <Tag className={`${s.panel} ${className}`} {...rest}>{children}</Tag>;
}
