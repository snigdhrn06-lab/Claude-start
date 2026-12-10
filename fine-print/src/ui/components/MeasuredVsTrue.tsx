import { scaleLinear, scalePoint } from 'd3-scale';
import { line } from 'd3-shape';
import type { GameState } from '../../engine';
import { fullCycle } from '../derive';

interface Pt { q: number; v: number }

/** Two aligned panels: what the scorecard said vs what each quarter's work was worth (full cycle). */
export function MeasuredVsTrue({ game, upTo, compare }: { game: GameState; upTo?: number; compare?: { label: string; game: GameState } }) {
  const n = Math.min(upTo ?? game.results.length, game.results.length);
  const qs = Array.from({ length: 5 }, (_, i) => i);
  const fc = fullCycle(game);
  const measured: Pt[] = [{ q: 0, v: 100 }, ...game.results.slice(0, n).map((r) => ({ q: r.quarter, v: (r.rms.reduce((s, x) => s + x.score, 0) / r.rms.length) * 100 }))];
  const value: Pt[] = [{ q: 0, v: fc[0] ?? 0 }, ...game.results.slice(0, n).map((r) => ({ q: r.quarter, v: fc[r.quarter] ?? 0 }))];
  let cmpValue: Pt[] | null = null;
  if (compare) {
    const f2 = fullCycle(compare.game);
    cmpValue = [{ q: 0, v: f2[0] ?? 0 }, ...compare.game.results.slice(0, n).map((r) => ({ q: r.quarter, v: f2[r.quarter] ?? 0 }))];
  }
  const W = 560, H = 120, L = 52, R = 14, gap = 44;
  const x = scalePoint<number>().domain(qs).range([L, W - R]);
  const mMax = Math.max(200, ...measured.map((p) => p.v)) * 1.05;
  const yM = scaleLinear().domain([0, mMax]).range([H, 10]).nice();
  const vAll = [...value, ...(cmpValue ?? [])].map((p) => p.v);
  const vLo = Math.min(-5, ...vAll), vHi = Math.max(5, ...vAll);
  const yV = scaleLinear().domain([vLo * 1.1, vHi * 1.1]).range([H + gap + H, H + gap + 10]).nice();
  const lm = line<Pt>().x((p) => x(p.q)!).y((p) => yM(p.v));
  const lv = line<Pt>().x((p) => x(p.q)!).y((p) => yV(p.v));
  const summary = `Scorecard average by quarter: ${measured.map((p) => `Q${p.q} ${Math.round(p.v)}%`).join(', ')}. Full-cycle value of each quarter's work: ${value.map((p) => `Q${p.q} ₹${p.v.toFixed(1)}L`).join(', ')}.`;
  return (
    <figure className="chart" style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H * 2 + gap + 28}`} role="img" aria-label={summary}>
        <g className="axis">
          {yM.ticks(3).map((t) => (
            <g key={`m${t}`}><line x1={L} x2={W - R} y1={yM(t)} y2={yM(t)} /><text x={L - 8} y={yM(t) + 4} textAnchor="end">{t}%</text></g>
          ))}
          {yV.ticks(4).map((t) => (
            <g key={`v${t}`}><line x1={L} x2={W - R} y1={yV(t)} y2={yV(t)} className={t === 0 ? 'zero' : ''} /><text x={L - 8} y={yV(t) + 4} textAnchor="end">{t}</text></g>
          ))}
          {qs.map((q) => <text key={q} x={x(q)} y={H * 2 + gap + 22} textAnchor="middle">Q{q}</text>)}
        </g>
        <text x={L} y={4} className="axis" style={{ font: '600 11px var(--font-sans)', fill: 'var(--ink)' }}>WHAT THE SCORECARD SAID · average score vs target</text>
        <text x={L} y={H + gap - 6} style={{ font: '600 11px var(--font-sans)', fill: 'var(--ink)' }}>WHAT THE QUARTER WAS WORTH · full-cycle value, ₹ lakh</text>
        <path d={lm(measured) ?? ''} fill="none" stroke="var(--stamp-blue)" strokeWidth={2.5} />
        {measured.map((p) => <rect key={p.q} x={x(p.q)! - 4} y={yM(p.v) - 4} width={8} height={8} fill="var(--stamp-blue)" />)}
        {cmpValue && <path d={lv(cmpValue) ?? ''} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="5 4" />}
        <path d={lv(value) ?? ''} fill="none" stroke="var(--ledger-green)" strokeWidth={2.5} />
        {value.map((p) => <circle key={p.q} cx={x(p.q)} cy={yV(p.v)} r={4.5} fill={p.v < 0 ? 'var(--audit-red)' : 'var(--ledger-green)'} />)}
      </svg>
      <figcaption className="tiny muted">
        Full-cycle value counts every later cost back to the quarter whose work caused it: lapses, remediation, clawbacks, and the conduct risk the Board will price.
        {compare && <> Dashed: {compare.label}.</>}
      </figcaption>
    </figure>
  );
}
