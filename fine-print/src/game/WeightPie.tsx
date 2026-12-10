import { arc, pie } from 'd3-shape';
import type { Metric } from '../engine';
import { metricLabel } from '../content/terms';
import { METRIC_COLOR } from './PlanBuilder';

/** Donut of the bonus weights. Slices tween with CSS; labels sit in the legend beside it. */
export function WeightPie({ points, size = 168 }: { points: Record<Metric, number>; size?: number }) {
  const entries = (Object.entries(points) as [Metric, number][]).filter(([, v]) => v > 0);
  const r = size / 2;
  const arcs = pie<[Metric, number]>().value((d) => d[1]).sort(null).padAngle(0.025)(entries);
  const a = arc<(typeof arcs)[number]>().innerRadius(r * 0.58).outerRadius(r - 2).cornerRadius(4);
  const desc = entries.map(([m, v]) => `${metricLabel(m)} ${v}%`).join(', ') || 'no measures: salary only';
  return (
    <svg width={size} height={size} viewBox={`${-r} ${-r} ${size} ${size}`} role="img" aria-label={`Bonus weights: ${desc}`} style={{ flex: 'none' }}>
      <circle r={r - 2} fill="none" stroke="var(--line)" strokeWidth="1" />
      {arcs.map((d) => <path key={d.data[0]} d={a(d) ?? ''} fill={METRIC_COLOR[d.data[0]]} style={{ transition: 'd var(--t-medium) var(--ease-out)' }} />)}
      <text textAnchor="middle" dy="-0.2em" className="num" style={{ fontSize: 22, fontWeight: 700, fill: 'var(--text)' }}>{entries.length}</text>
      <text textAnchor="middle" dy="1.3em" style={{ fontSize: 11, fill: 'var(--text-muted)' }}>{entries.length === 1 ? 'measure' : 'measures'}</text>
    </svg>
  );
}
