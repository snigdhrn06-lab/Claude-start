// The district map at night: outline, blocks, rivers, roads, branches, agents, SHGs.
import type { District } from '../sim/district';
import { Cam, camXform, icon, text } from './kit';
import { C, hexA } from './palette';
import { FX } from './render';
import type { JudgeData } from '../sim/world';
import { lerp } from './easing';

type Ctx = CanvasRenderingContext2D;
interface Paths { outline: Path2D; rivers: Path2D[]; roads: Path2D; cells: Path2D }
const cache = new WeakMap<District, Paths>();

function smoothPath(pts: [number, number][], closed: boolean): Path2D {
  const p = new Path2D();
  const n = pts.length;
  if (!n) return p;
  const mid = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as [number, number];
  if (closed) {
    const m0 = mid(pts[n - 1], pts[0]);
    p.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const m = mid(pts[i], pts[(i + 1) % n]);
      p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    p.closePath();
  } else {
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const m = mid(pts[i], pts[i + 1]);
      p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    p.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }
  return p;
}

export function paths(d: District): Paths {
  let c = cache.get(d);
  if (c) return c;
  const roads = new Path2D();
  for (const [a, b] of d.roads) { roads.moveTo(a[0], a[1]); roads.lineTo(b[0], b[1]); }
  const cells = new Path2D();
  for (const b of d.blocks) {
    if (!b.cell.length) continue;
    cells.moveTo(b.cell[0][0], b.cell[0][1]);
    for (const q of b.cell) cells.lineTo(q[0], q[1]);
    cells.closePath();
  }
  c = { outline: smoothPath(d.outline, true), rivers: d.rivers.map((r) => smoothPath(r, false)), roads, cells };
  cache.set(d, c);
  return c;
}

export interface MapOpts { alpha?: number; rivers?: number; roads?: number; blocks?: number; rails?: number; labels?: number; month?: number; fill?: number; cx?: number; cy?: number }

export function drawMap(ctx: Ctx, cam: Cam, data: JudgeData, o: MapOpts = {}) {
  const d = data.district;
  const P = paths(d);
  const { s, tx, ty } = camXform(cam, o.cx, o.cy);
  const a = o.alpha ?? 1;
  if (a <= 0.002) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.transform(s, 0, 0, s, tx, ty);
  // land
  const g = ctx.createRadialGradient(500, 320, 40, 500, 320, 520);
  g.addColorStop(0, `rgba(22,32,64,${0.55 * (o.fill ?? 1)})`);
  g.addColorStop(1, `rgba(10,15,32,${0.5 * (o.fill ?? 1)})`);
  ctx.fillStyle = g;
  ctx.fill(P.outline);
  ctx.save();
  ctx.clip(P.outline);
  if ((o.roads ?? 1) > 0) {
    ctx.strokeStyle = `rgba(200,210,255,${0.07 * (o.roads ?? 1)})`;
    ctx.lineWidth = 1.1 / s;
    ctx.stroke(P.roads);
  }
  if ((o.rivers ?? 1) > 0) {
    for (const r of P.rivers) {
      ctx.strokeStyle = `rgba(91,124,255,${0.10 * (o.rivers ?? 1)})`;
      ctx.lineWidth = 9 / s;
      ctx.stroke(r);
      ctx.strokeStyle = `rgba(120,150,255,${0.32 * (o.rivers ?? 1)})`;
      ctx.lineWidth = 1.8 / s;
      ctx.stroke(r);
    }
  }
  if ((o.blocks ?? 1) > 0) {
    ctx.setLineDash([6 / s, 7 / s]);
    ctx.strokeStyle = `rgba(255,255,255,${0.09 * (o.blocks ?? 1)})`;
    ctx.lineWidth = 1.4 / s;
    ctx.stroke(P.cells);
    ctx.setLineDash([]);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.6 / s;
  ctx.stroke(P.outline);
  ctx.strokeStyle = 'rgba(120,150,255,0.06)';
  ctx.lineWidth = 14 / s;
  ctx.stroke(P.outline);
  ctx.restore();

  const rails = o.rails ?? 1;
  if (rails > 0.01) {
    const month = o.month ?? 24;
    for (const ag of d.agents) {
      const x = tx + ag.x * s, y = ty + ag.y * s;
      const gone = ag.goneMonth !== null && ag.goneMonth <= month;
      ctx.save();
      ctx.globalAlpha = a * rails * (gone ? 0.35 : 0.75);
      ctx.strokeStyle = gone ? C.ember : 'rgba(53,208,186,0.9)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, 4.5 * Math.min(2, Math.sqrt(cam.zoom)), 0, Math.PI * 2);
      ctx.stroke();
      if (gone) {
        ctx.beginPath();
        ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const b of d.branches) {
      const x = tx + b.x * s, y = ty + b.y * s;
      icon(ctx, 'bank', x, y, 20 * Math.min(1.8, Math.sqrt(cam.zoom)), C.teal, a * rails * 0.95, 2);
    }
  }
  if ((o.labels ?? 0) > 0.01) {
    for (const b of d.blocks) text(ctx, b.name.toUpperCase(), tx + b.cx * s, ty + b.cy * s, { size: 14, weight: 600, color: C.mute, align: 'center', alpha: a * (o.labels ?? 0) * 0.6, tracking: 3, font: 'mono' });
  }
}

export const STATE_RGB = [[246, 185, 74], [239, 83, 80], [92, 98, 118]] as const;
export const STATE_I = [0.16, 0.13, 0.085];

/** Blend between monthly light states at fractional month mf (1..42). */
export function lightAt(light: Uint8Array, i: number, mf: number): [number, number, number, number] {
  const M = 42;
  const m0 = Math.max(1, Math.min(M, Math.floor(mf)));
  const m1 = Math.min(M, m0 + 1);
  const f = Math.max(0, Math.min(1, mf - m0));
  const s0 = light[i * M + m0 - 1], s1 = light[i * M + m1 - 1];
  const c0 = STATE_RGB[s0], c1 = STATE_RGB[s1];
  return [lerp(c0[0], c1[0], f), lerp(c0[1], c1[1], f), lerp(c0[2], c1[2], f), lerp(STATE_I[s0], STATE_I[s1], f)];
}

/** Draw every account as a point of light, coloured by its state in month mf. */
export function drawAccounts(fx: FX, cam: Cam, data: JudgeData, light: Uint8Array, mf: number, o: { alpha?: number; filter?: (i: number) => number; cx?: number; cy?: number } = {}) {
  const { s, tx, ty } = camXform(cam, o.cx, o.cy);
  const a = o.alpha ?? 1;
  const zoomBoost = Math.min(3, 0.75 + cam.zoom * 0.25);
  const n = data.n;
  const sizeBig = cam.zoom > 3 ? 2 : 1;
  const scaleN = Math.sqrt(60000 / n);
  for (let i = 0; i < n; i++) {
    const f = o.filter ? o.filter(i) : 1;
    if (f <= 0) continue;
    const x = tx + data.ax[i] * s, y = ty + data.ay[i] * s;
    const c = lightAt(light, i, mf);
    fx.pt(x, y, c[0], c[1], c[2], c[3] * a * f * zoomBoost * scaleN, sizeBig);
  }
}
