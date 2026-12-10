import { useId, useState, type ReactNode } from 'react';

export interface TipContent { title?: string; formula?: string; inputs?: Record<string, number | string>; lines?: { label: string; value: string }[]; note?: string }

/** A figure with a formula tooltip, reachable by hover and keyboard focus. */
export function Fig({ children, tip, className = '', as: Tag = 'span' }: { children: ReactNode; tip: TipContent; className?: string; as?: 'span' | 'div' }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <Tag
      className={`fig ${className}`}
      tabIndex={0}
      aria-describedby={open ? id : undefined}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
    >
      {children}
      {open && (
        <span role="tooltip" id={id} className="tip">
          {tip.title && <span className="tip-title">{tip.title}</span>}
          {tip.formula && <span className="tip-formula">{tip.formula}</span>}
          {tip.inputs && (
            <span className="tip-inputs">
              {Object.entries(tip.inputs).map(([k, v]) => (
                <span key={k} className="tip-row"><span>{k}</span><span>{typeof v === 'number' ? fmt(v) : v}</span></span>
              ))}
            </span>
          )}
          {tip.lines && (
            <span className="tip-inputs">
              {tip.lines.map((l, i) => <span key={i} className="tip-row"><span>{l.label}</span><span>{l.value}</span></span>)}
            </span>
          )}
          {tip.note && <span className="tip-note">{tip.note}</span>}
        </span>
      )}
    </Tag>
  );
}

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : Math.abs(v) >= 100 ? v.toFixed(1) : v.toFixed(3).replace(/0+$/, '').replace(/\.$/, ''));
