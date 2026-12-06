// Shared staging for the deck-aligned chapters: headers, card wipes, scan sweeps,
// impact flares, sourced numbers. Everything is a function of scene time.
import { clamp, easeOutBack, easeOutCubic, easeOutExpo, seg } from '../easing';
import { glow, measure, panel, roundRect, text, wrap } from '../kit';
import { C, hexA } from '../palette';
import { VW, VH } from '../render';
import { fact, type FactId } from '../../data/facts';

type Ctx = CanvasRenderingContext2D;
export const BX0 = 96, BX1 = 1824; // board left and right edges
export const ease = (t: number, a: number, d = 0.45) => easeOutCubic(seg(t, a, a + d));
export const snap = (t: number, a: number, d = 0.4) => easeOutExpo(seg(t, a, a + d));
export const bounce = (t: number, a: number, d = 0.5) => (t <= a ? 0 : easeOutBack(seg(t, a, a + d), 1.8));

/** Deep, slightly graded background with a slow drifting haze and a faint grid. */
export function stageBg(ctx: Ctx, amb: number, tint = C.blue, grid = 0.5) {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, '#060A17');
  g.addColorStop(1, '#03050B');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);
  const hx = VW * (0.5 + 0.25 * Math.sin(amb * 0.11)), hy = VH * (0.45 + 0.1 * Math.cos(amb * 0.09));
  const r = ctx.createRadialGradient(hx, hy, 0, hx, hy, 1100);
  r.addColorStop(0, hexA(tint, 0.1));
  r.addColorStop(1, hexA(tint, 0));
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, VW, VH);
  if (grid > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(140,160,255,${0.035 * grid})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= VW; x += 64) { ctx.moveTo(x, 0); ctx.lineTo(x, VH); }
    for (let y = 0; y <= VH; y += 64) { ctx.moveTo(0, y); ctx.lineTo(VW, y); }
    ctx.stroke();
    ctx.restore();
  }
}

/** Chapter header: mono kicker, then a sentence-case headline that types in with a cursor. */
export function header(ctx: Ctx, t: number, kicker: string, title: string, o: { at?: number; x?: number; y?: number; color?: string } = {}) {
  const at = o.at ?? 0.55;
  const x = o.x ?? BX0, y = o.y ?? 150;
  const k = ease(t, at, 0.3);
  if (k <= 0) return;
  ctx.save();
  ctx.fillStyle = o.color ?? C.gold;
  ctx.globalAlpha = k;
  ctx.fillRect(x, y - 44, 28 * k, 3);
  ctx.restore();
  text(ctx, kicker, x + 40, y - 36, { size: 20, font: 'mono', color: o.color ?? C.gold, alpha: k, tracking: 4 });
  const p = clamp((t - at - 0.1) / 0.55);
  const n = Math.ceil(title.length * p);
  text(ctx, title.slice(0, n), x, y + 18, { size: 54, weight: 800, font: 'display', alpha: k });
  if (p < 1 && p > 0) {
    const w = measure(ctx, title.slice(0, n), 54, 800, 'display');
    ctx.fillStyle = o.color ?? C.gold;
    ctx.fillRect(x + w + 6, y - 22, 4, 46);
  }
}

/** A glass card that wipes in from the left with a bright leading edge. Returns its reveal 0..1. */
export function card(ctx: Ctx, x: number, y: number, w: number, h: number, p: number, o: { accent?: string; tint?: string; glowCol?: string; r?: number } = {}) {
  if (p <= 0) return 0;
  const q = easeOutExpo(p);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 60, y - 60, (w + 120) * q, h + 120);
  ctx.clip();
  panel(ctx, x, y, w, h, { tint: o.tint, r: o.r ?? 18, glow: o.glowCol });
  if (o.accent) {
    ctx.fillStyle = o.accent;
    roundRect(ctx, x, y + 18, 4, h - 36, 2);
    ctx.fill();
  }
  ctx.restore();
  if (q < 0.995) {
    const ex = x + w * q;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(ex - 60, 0, ex + 4, 0);
    g.addColorStop(0, hexA(o.accent ?? C.paper, 0));
    g.addColorStop(1, hexA(o.accent ?? C.paper, 0.55 * (1 - q)));
    ctx.fillStyle = g;
    ctx.fillRect(ex - 60, y, 64, h);
    ctx.restore();
  }
  return q;
}

/** Content alpha inside a card: content arrives just after the wipe. */
export const inside = (p: number) => clamp((p - 0.35) / 0.5);

/** A soft scan sweep across a rectangle (used on the hold to keep boards alive). */
export function sweep(ctx: Ctx, x: number, y: number, w: number, h: number, ph: number, color = C.paper, a = 0.06) {
  const u = ph - Math.floor(ph);
  const sx = x - 200 + (w + 400) * u;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(sx - 160, 0, sx + 160, 0);
  g.addColorStop(0, hexA(color, 0));
  g.addColorStop(0.5, hexA(color, a));
  g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(sx - 160, y, 320, h);
  ctx.restore();
}

/** Impact flare: a bright core, a horizontal anamorphic line and a ring. p is 0..1 from the impact. */
export function impact(ctx: Ctx, x: number, y: number, p: number, color = C.gold, size = 1) {
  if (p <= 0 || p >= 1) return;
  const a = 1 - p;
  glow(ctx, x, y, 160 * size, color, a);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const L = 520 * size * (0.4 + p);
  const g = ctx.createLinearGradient(x - L, 0, x + L, 0);
  g.addColorStop(0, hexA(color, 0));
  g.addColorStop(0.5, hexA(color, 0.9 * a));
  g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - L, y - 1.5, L * 2, 3);
  ctx.strokeStyle = hexA(color, 0.7 * a);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 20 + easeOutCubic(p) * 140 * size, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Real-world number source line, with ◆ when the team still has to verify it. */
export function src(ctx: Ctx, id: FactId, x: number, y: number, a = 1, align: CanvasTextAlign = 'left', size = 18) {
  const f = fact(id);
  text(ctx, `${f.source}${f.status === 'to-verify' ? ' ◆' : ''}`, x, y, { size, font: 'mono', color: C.mute, alpha: a, align });
}

/** "Simulated" tag for numbers computed by the synthetic world. */
export function simTag(ctx: Ctx, x: number, y: number, a = 1, label = 'SIMULATED', align: 'left' | 'right' = 'left') {
  if (a <= 0) return;
  const w = measure(ctx, label, 16, 700, 'mono') + 20;
  const x0 = align === 'right' ? x - w : x;
  ctx.save();
  ctx.globalAlpha *= a;
  roundRect(ctx, x0, y - 15, w, 26, 6);
  ctx.strokeStyle = hexA(C.teal, 0.6);
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();
  text(ctx, label, x0 + 10, y + 4, { size: 16, weight: 700, font: 'mono', color: C.teal, alpha: a, tracking: 1 });
}

/** Wrapped paragraph; returns the y after the last line. */
export function para(ctx: Ctx, s: string, x: number, y: number, w: number, o: { size?: number; color?: string; alpha?: number; weight?: number; lh?: number; align?: CanvasTextAlign } = {}) {
  const size = o.size ?? 22;
  const lines = wrap(ctx, s, w, size, o.weight ?? 500);
  const lh = o.lh ?? size * 1.32;
  lines.forEach((l, k) => text(ctx, l, x, y + k * lh, { size, color: o.color ?? C.paper, alpha: o.alpha, weight: o.weight ?? 500, align: o.align }));
  return y + lines.length * lh;
}

/** Arrow from (x1,y1) to (x2,y2), drawn to progress p, optional dash flow. */
export function arrow(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, p: number, color: string, o: { w?: number; dash?: number[]; flow?: number; head?: boolean } = {}) {
  if (p <= 0) return;
  const x = x1 + (x2 - x1) * p, y = y1 + (y2 - y1) * p;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = o.w ?? 2;
  if (o.dash) { ctx.setLineDash(o.dash); ctx.lineDashOffset = -(o.flow ?? 0); }
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  if (o.head !== false && p > 0.6) {
    const a = Math.atan2(y2 - y1, x2 - x1), s = 11;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(a - 0.45) * s, y - Math.sin(a - 0.45) * s);
    ctx.lineTo(x - Math.cos(a + 0.45) * s, y - Math.sin(a + 0.45) * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Number with a scramble-to-value effect while p < 1 (digits flicker, then lock). */
export function scramble(s: string, p: number, seed = 1) {
  if (p >= 1) return s;
  if (p <= 0) return '';
  const lock = Math.floor(s.length * p);
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (i < lock || !/[0-9]/.test(c)) out += c;
    else out += String(Math.floor((Math.sin((i + 1) * 91.7 + p * 400 + seed) * 0.5 + 0.5) * 10) % 10);
  }
  return out;
}
