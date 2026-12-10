import type { Allocation } from '../../engine';
import { ACTIVITY as ACTION_INFO } from '../../content/terms';
import { ACT_ORDER, fillFor } from './Patterns';

export function allocText(a: Allocation): string {
  return ACT_ORDER.filter((k) => a[k] > 0).map((k) => `${ACTION_INFO[k].short} ${a[k]}`).join(', ');
}

export function AllocationBar({ a, height = 18, label }: { a: Allocation; height?: number; label?: string }) {
  let x = 0;
  return (
    <svg className="allocbar-svg" viewBox="0 0 100 10" preserveAspectRatio="none" width="100%" height={height} role="img" aria-label={`${label ? label + ': ' : ''}${allocText(a)} (of 10 effort units)`}>
      {ACT_ORDER.map((k) => {
        const w = a[k] * 10;
        const r = w > 0 ? <rect key={k} x={x} y={0} width={w} height={10} fill={fillFor(k)} stroke="var(--paper)" strokeWidth={0.4} vectorEffect="non-scaling-stroke" /> : null;
        x += w;
        return r;
      })}
      <rect x={0} y={0} width={100} height={10} fill="none" stroke="var(--ink-2)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function ActionLegend() {
  return (
    <div className="legend" aria-label="Activity key">
      {ACT_ORDER.map((k) => (
        <span key={k}><svg width="14" height="14" aria-hidden="true"><rect x="0.5" y="0.5" width="13" height="13" fill={fillFor(k)} stroke="var(--ink-2)" strokeWidth="0.5" /></svg>{ACTION_INFO[k].short}</span>
      ))}
    </div>
  );
}
