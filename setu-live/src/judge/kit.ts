// The scene helper kit: text, kinetic type, count-ups, paths, panels, chips, icons, glows, camera.
import { clamp, easeOutBack, easeOutCubic, seg } from './easing';
import { C, FONT, hexA } from './palette';
import { ICONS, IconName } from '../ui/iconPaths';
import { VW, VH } from './render';

type Ctx = CanvasRenderingContext2D;
export interface TextOpts { size?: number; weight?: number; color?: string; align?: CanvasTextAlign; baseline?: CanvasTextBaseline; font?: 'display' | 'body' | 'mono' | 'deva'; alpha?: number; tracking?: number; maxWidth?: number; shadow?: string }

export function font(size: number, weight = 500, fam: TextOpts['font'] = 'body') {
  return `${weight} ${size}px ${FONT[fam ?? 'body']}`;
}

export const MIN_TEXT = 20;

export function text(ctx: Ctx, s: string, x: number, y: number, o: TextOpts = {}) {
  if (o.alpha !== undefined && o.alpha <= 0.002) return;
  ctx.save();
  // projector floor: nothing on the film is drawn smaller than MIN_TEXT
  ctx.font = font(Math.max(MIN_TEXT, o.size ?? 24), o.weight ?? 500, o.font);
  ctx.fillStyle = o.color ?? C.paper;
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = o.baseline ?? 'alphabetic';
  if (o.alpha !== undefined) ctx.globalAlpha *= clamp(o.alpha);
  if (o.tracking) (ctx as any).letterSpacing = `${o.tracking}px`;
  if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = 24; }
  ctx.fillText(s, x, y, o.maxWidth);
  ctx.restore();
}

export function measure(ctx: Ctx, s: string, size: number, weight = 500, fam: TextOpts['font'] = 'body') {
  ctx.save();
  ctx.font = font(Math.max(MIN_TEXT, size), weight, fam);
  const w = ctx.measureText(s).width;
  ctx.restore();
  return w;
}

/** Wrap text into lines that fit `maxWidth`. */
export function wrap(ctx: Ctx, s: string, maxWidth: number, size: number, weight = 500, fam: TextOpts['font'] = 'body'): string[] {
  ctx.save();
  ctx.font = font(Math.max(MIN_TEXT, size), weight, fam);
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  ctx.restore();
  return lines;
}

/** Per-letter stagger with overshoot. p is 0..1 progress of the reveal. */
export function kineticText(ctx: Ctx, s: string, x: number, y: number, p: number, o: TextOpts & { stagger?: number; rise?: number } = {}) {
  if (p <= 0) return;
  const size = o.size ?? 72;
  ctx.save();
  ctx.font = font(size, o.weight ?? 800, o.font ?? 'display');
  if (o.tracking) (ctx as any).letterSpacing = `${o.tracking}px`;
  const total = ctx.measureText(s).width;
  let cx = o.align === 'center' ? x - total / 2 : o.align === 'right' ? x - total : x;
  const n = s.length;
  const st = o.stagger ?? 0.5;
  ctx.fillStyle = o.color ?? C.paper;
  ctx.textBaseline = o.baseline ?? 'alphabetic';
  const base = o.alpha ?? 1;
  for (let i = 0; i < n; i++) {
    const ch = s[i];
    const w = ctx.measureText(ch).width;
    const a0 = (i / Math.max(1, n)) * st;
    const lp = seg(p, a0, a0 + (1 - st));
    if (lp > 0) {
      ctx.globalAlpha = base * clamp(lp * 1.6);
      const dy = (1 - easeOutBack(lp, 2.2)) * (o.rise ?? size * 0.45);
      ctx.fillText(ch, cx, y + dy);
    }
    cx += w + (o.tracking ?? 0);
  }
  ctx.restore();
}

export function countUp(v: number, p: number, decimals = 0) {
  const x = v * easeOutCubic(p);
  return x.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}
export const fmt = (v: number, d = 0) => v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = (v: number, d = 1) => (v * 100).toFixed(d) + '%';

/** Stroke a polyline up to progress p (0..1). */
export function drawPath(ctx: Ctx, pts: [number, number][], p: number) {
  if (pts.length < 2 || p <= 0) return;
  const L: number[] = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const target = L[L.length - 1] * clamp(p);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    if (L[i] <= target) ctx.lineTo(pts[i][0], pts[i][1]);
    else {
      const f = (target - L[i - 1]) / (L[i] - L[i - 1] || 1);
      ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f);
      break;
    }
  }
  ctx.stroke();
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Glass panel: dark translucent fill, hairline, a highlight on the top edge, soft shadow. */
export function panel(ctx: Ctx, x: number, y: number, w: number, h: number, o: { alpha?: number; r?: number; tint?: string; stroke?: string; glow?: string } = {}) {
  const a = o.alpha ?? 1;
  if (a <= 0.002) return;
  const r = o.r ?? 22;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.shadowColor = o.glow ?? 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = o.glow ? 40 : 50;
  ctx.shadowOffsetY = o.glow ? 0 : 18;
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = o.tint ?? 'rgba(12,18,38,0.78)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1;
  ctx.strokeStyle = o.stroke ?? 'rgba(255,255,255,0.10)';
  ctx.stroke();
  // top highlight
  const g = ctx.createLinearGradient(0, y, 0, y + 40);
  g.addColorStop(0, 'rgba(255,255,255,0.07)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  roundRect(ctx, x + 1, y + 1, w - 2, Math.min(40, h - 2), r - 1);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

const pathCache = new Map<string, Path2D>();
export function icon(ctx: Ctx, name: IconName, x: number, y: number, size: number, color: string, alpha = 1, lw = 2) {
  if (alpha <= 0.002) return;
  let p = pathCache.get(name);
  if (!p) { p = new Path2D(ICONS[name]); pathCache.set(name, p); }
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(p);
  ctx.restore();
}

/** Status chip. Colour never carries meaning alone: pass/fail always shows an icon and a word. */
export function chip(ctx: Ctx, x: number, y: number, label: string, o: { color?: string; fill?: string; icon?: IconName; size?: number; alpha?: number; align?: 'left' | 'center' | 'right'; mono?: boolean } = {}) {
  const a = o.alpha ?? 1;
  if (a <= 0.002) return 0;
  const size = Math.max(MIN_TEXT, o.size ?? 18);
  const pad = size * 0.75;
  const iw = o.icon ? size * 1.15 : 0;
  const w = measure(ctx, label, size, 600, o.mono ? 'mono' : 'body') + pad * 2 + iw;
  const h = size * 1.9;
  let x0 = x;
  if (o.align === 'center') x0 = x - w / 2;
  if (o.align === 'right') x0 = x - w;
  ctx.save();
  ctx.globalAlpha *= a;
  roundRect(ctx, x0, y - h / 2, w, h, h / 2);
  ctx.fillStyle = o.fill ?? hexA(o.color ?? C.paper, 0.12);
  ctx.fill();
  ctx.strokeStyle = hexA(o.color ?? C.paper, 0.45);
  ctx.lineWidth = 1;
  ctx.stroke();
  if (o.icon) icon(ctx, o.icon, x0 + pad + size * 0.45, y, size * 0.95, o.color ?? C.paper, 1, 2.4);
  text(ctx, label, x0 + pad + iw, y + size * 0.36, { size, weight: 600, color: o.color ?? C.paper, font: o.mono ? 'mono' : 'body' });
  ctx.restore();
  return w;
}

export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, a = 1) {
  if (a <= 0.002) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexA(color, 0.55 * a));
  g.addColorStop(0.4, hexA(color, 0.18 * a));
  g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

export function shockwave(ctx: Ctx, x: number, y: number, p: number, color: string, maxR = 120) {
  if (p <= 0 || p >= 1) return;
  ctx.save();
  ctx.strokeStyle = hexA(color, (1 - p) * 0.8);
  ctx.lineWidth = 3 * (1 - p) + 0.5;
  ctx.beginPath();
  ctx.arc(x, y, easeOutCubic(p) * maxR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function hairline(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color = C.line, w = 1, dash?: number[]) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function fillBg(ctx: Ctx, top = '#070B18', bottom = '#04060D') {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);
}

/** Small source line, the answer to "where does that number come from?". */
export function source(ctx: Ctx, s: string, x: number, y: number, alpha = 1, align: CanvasTextAlign = 'left') {
  text(ctx, s, x, y, { size: 15, weight: 500, color: C.mute, alpha, align, font: 'mono' });
}

// ---------- camera for map scenes ----------
export interface Cam { cx: number; cy: number; zoom: number }
export const BASE_SCALE = 1.42;
export function camXform(cam: Cam, centerX = VW / 2, centerY = VH / 2 + 10) {
  const s = BASE_SCALE * cam.zoom;
  return { s, tx: centerX - cam.cx * s, ty: centerY - cam.cy * s };
}
export const camLerp = (a: Cam, b: Cam, t: number): Cam => {
  // zoom interpolated in log space so dives feel even
  const z = Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * t);
  const wa = 1 / a.zoom, wb = 1 / b.zoom, wz = 1 / z;
  const f = Math.abs(wb - wa) > 1e-6 ? (wa - wz) / (wa - wb) : t;
  return { cx: a.cx + (b.cx - a.cx) * f, cy: a.cy + (b.cy - a.cy) * f, zoom: z };
};
export const HOME: Cam = { cx: 500, cy: 320, zoom: 1 };
