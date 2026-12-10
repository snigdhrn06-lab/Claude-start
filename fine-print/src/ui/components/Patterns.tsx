import type { Action } from '../../engine';

/** SVG pattern definitions so colour is never the only cue. Render once near the root. */
export function PatternDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="pat-ADV" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="var(--act-adv)" /></pattern>
        <pattern id="pat-SERV" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="var(--act-serv)" /><circle cx="3" cy="3" r="1.1" fill="#1f3f36" /></pattern>
        <pattern id="pat-REF" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="var(--act-ref)" /></pattern>
        <pattern id="pat-ACQ" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--act-acq)" /><line x1="0" y1="0" x2="0" y2="6" stroke="#22385e" strokeWidth="1.6" /></pattern>
        <pattern id="pat-PUSH" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="var(--act-push)" /></pattern>
        <pattern id="pat-GHOST" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#f3dcd8" /><path d="M0 0L6 6M6 0L0 6" stroke="var(--act-ghost)" strokeWidth="1.3" /></pattern>
        <pattern id="pat-COAST" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="var(--act-coast)" /></pattern>
      </defs>
    </svg>
  );
}

export const ACT_ORDER: Action[] = ['ADV', 'SERV', 'REF', 'ACQ', 'PUSH', 'GHOST', 'COAST'];
export const fillFor = (a: Action) => `url(#pat-${a})`;

export function Swatch({ a }: { a: Action }) {
  return (
    <svg width="14" height="14" aria-hidden="true" className="swatch"><rect x="0.5" y="0.5" width="13" height="13" fill={fillFor(a)} stroke="var(--ink-2)" strokeWidth="0.5" /></svg>
  );
}
