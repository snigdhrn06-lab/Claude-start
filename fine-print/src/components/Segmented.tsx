import { play } from '../lib/sound';
import s from './Segmented.module.css';

export function Segmented<T extends string | number | boolean>({ label, value, options, onChange, size = 'md' }: { label: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; size?: 'md' | 'lg' }) {
  const i = options.findIndex((o) => o.v === value);
  return (
    <div className={`${s.seg} ${s[size]}`} role="radiogroup" aria-label={label}>
      {options.map((o, idx) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={o.v === value} tabIndex={o.v === value || (i < 0 && idx === 0) ? 0 : -1}
          onClick={() => { play('toggle'); onChange(o.v); }}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            const n = options[(Math.max(0, i) + d + options.length) % options.length];
            onChange(n.v);
            (e.currentTarget.parentElement?.children[options.indexOf(n)] as HTMLElement | undefined)?.focus();
          }}>{o.label}</button>
      ))}
    </div>
  );
}
