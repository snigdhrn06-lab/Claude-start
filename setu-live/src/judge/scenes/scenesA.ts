// Chapters 00 to 03.
import { clamp, easeInOutCubic, easeInOutSine, easeOutCubic, easeOutQuint, h1, inOut, lerp, seg } from '../easing';
import { Cam, HOME, camLerp, camXform, chip, drawPath, fillBg, fmt, glow, hairline, icon, kineticText, panel, pct, shockwave, source, text } from '../kit';
import { drawAccounts, drawMap, lightAt } from '../map';
import { C, CAUSE_COLORS, CAUSE_RGB, hexA } from '../palette';
import { VW } from '../render';
import { CAUSE_ICONS } from '../../ui/iconPaths';
import { CAUSE_LABEL, CAUSES } from '../../sim/assumptions';
import { fact } from '../../data/facts';
import type { SceneFn } from './types';

export const MAPCAM: Cam = { cx: 520, cy: 322, zoom: 0.93 };

// ---------------------------------------------------------------- 00 Cold open
export const coldOpen: SceneFn = ({ ctx, fx, t, data, cache }) => {
  fillBg(ctx, '#04060D', '#03040A');
  const cx = VW / 2, cy = 470;
  // the first light
  const first = seg(t, 0.2, 1.4) * (1 - seg(t, 3.2, 4.2));
  if (first > 0) {
    glow(ctx, cx, cy, 90 + Math.sin(t * 3) * 8, C.gold, first);
    fx.pt(cx, cy, 255, 230, 170, 2.2 * first, 2);
  }
  const { s, tx, ty } = camXform(MAPCAM);
  const n = data.n;
  const tc = cache.textCount;
  const pts = cache.textPts;
  for (let i = 0; i < n; i++) {
    const ph = cache.phase[i];
    const d0 = 1.4 + ph * 2.3;
    const pin = easeOutQuint(seg(t, d0, d0 + 2.4));
    if (pin <= 0) continue;
    const ang = h1(i * 3 + 1) * Math.PI * 2;
    const R = 1150 + h1(i * 3 + 2) * 700;
    const sx = cx + Math.cos(ang) * R, sy = cy + Math.sin(ang) * R * 0.75;
    const j = (i * 7919) % tc;
    let gx = pts[j * 2] + (h1(i * 5) - 0.5) * 1.6, gy = pts[j * 2 + 1] + (h1(i * 5 + 1) - 0.5) * 1.6;
    gx += Math.sin(t * 1.1 + ph * 40) * 0.7;
    gy += Math.cos(t * 0.9 + ph * 31) * 0.7;
    const d1 = 18.6 + ph * 1.8;
    const pout = easeInOutCubic(seg(t, d1, d1 + 3.2));
    const mx = tx + data.ax[i] * s, my = ty + data.ay[i] * s;
    let x = lerp(sx, gx, pin), y = lerp(sy, gy, pin);
    // gentle arc on the way out
    if (pout > 0) {
      const arc = Math.sin(pout * Math.PI) * (40 + ph * 60);
      x = lerp(x, mx, pout);
      y = lerp(y, my, pout) - arc;
    }
    let r = 246, g = 185, b = 74, a = 0.2;
    if (pout > 0) {
      const lc = lightAt(data.lightSetu, i, 1);
      const f = seg(pout, 0.6, 1);
      r = lerp(r, lc[0], f); g = lerp(g, lc[1], f); b = lerp(b, lc[2], f); a = lerp(0.2, lc[3] * 0.95, pout);
    }
    const flicker = pin < 1 ? 1.4 : 1;
    fx.pt(x, y, r, g, b, a * flicker);
    // motion trail while in flight
    if (pin < 0.97) {
      const pp = easeOutQuint(seg(t - 0.05, d0, d0 + 2.4));
      fx.pt(lerp(sx, gx, pp), lerp(sy, gy, pp), r, g, b, a * 0.5);
    }
  }
  fx.flush(ctx, 1.0);
  // labels
  text(ctx, '60,000 SYNTHETIC ACCOUNTS · SEED ' + data.seed, 120, 120, { size: 16, font: 'mono', color: C.mute, alpha: inOut(t, 2.2, 19, 0.8), tracking: 2 });
  const sub = seg(t, 7.2, 9.4) * (1 - seg(t, 17.8, 18.8));
  if (sub > 0) {
    kineticText(ctx, 'Jan Dhan accounts opened.', cx, 700, seg(t, 7.2, 9), { size: 46, weight: 600, align: 'center', color: C.paper, alpha: sub, font: 'display' });
    kineticText(ctx, 'Access is solved.', cx, 766, seg(t, 8.4, 10.2), { size: 46, weight: 600, align: 'center', color: C.goldSoft, alpha: sub, font: 'display' });
    source(ctx, `${fact('accounts_total').display} · ${fact('accounts_total').source}`, cx, 822, sub * 0.9, 'center');
  }
  const map = seg(t, 21, 25);
  if (map > 0) drawMap(ctx, MAPCAM, data, { alpha: map, rails: seg(t, 23, 25), month: 1 });
};

// ---------------------------------------------------------------- 01 The quiet
function quietMonth(t: number) {
  return 1 + 23 * easeInOutSine(seg(t, 3, 30));
}

export const theQuiet: SceneFn = ({ ctx, fx, t, data }) => {
  fillBg(ctx);
  const mf = quietMonth(t);
  const push = easeInOutSine(seg(t, 31, 40));
  const cam = camLerp(MAPCAM, { cx: MAPCAM.cx - 10, cy: MAPCAM.cy, zoom: 1.0 }, push);
  drawMap(ctx, cam, data, { month: Math.floor(mf), labels: 0.8 });
  drawAccounts(fx, cam, data, data.lightSetu, mf);
  fx.flush(ctx, 0.95);
  // agents going dark
  const { s, tx, ty } = camXform(cam);
  for (const ag of data.district.agents) {
    if (ag.goneMonth === null || ag.goneMonth < 1 || ag.goneMonth > 24) continue;
    const p = (mf - ag.goneMonth) / 2;
    if (p > 0 && p < 1) {
      shockwave(ctx, tx + ag.x * s, ty + ag.y * s, p, C.ember, 90);
      glow(ctx, tx + ag.x * s, ty + ag.y * s, 50, C.ember, 1 - p);
    }
  }
  // month counter
  const ui = seg(t, 1, 2.5);
  text(ctx, 'MONTH', 110, 128, { size: 16, font: 'mono', color: C.mute, tracking: 3, alpha: ui });
  text(ctx, String(Math.floor(mf)).padStart(2, '0'), 106, 214, { size: 92, weight: 800, font: 'display', color: C.paper, alpha: ui });
  text(ctx, '/ 24', 230, 214, { size: 30, weight: 500, color: C.mute, alpha: ui });
  ctx.save();
  ctx.globalAlpha = ui;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(110, 240, 220, 4);
  ctx.fillStyle = C.paper;
  ctx.fillRect(110, 240, 220 * ((mf - 1) / 23), 4);
  ctx.restore();
  text(ctx, 'Demo district (synthetic), modelled on rural north Bihar', 110, 278, { size: 17, color: C.mute, alpha: ui });
  // legend
  const lg = seg(t, 1.5, 3);
  const items: [string, string, string][] = [
    [C.gold, 'Used recently', 'her own transaction in the last 3 months'],
    [C.ember, 'Quiet', 'no own transaction for 4 to 23 months'],
    ['#5C6276', 'Inoperative', '24 months without her own transaction'],
  ];
  items.forEach(([col, a, b], k) => {
    const y = 352 + k * 62;
    glow(ctx, 122, y - 7, 18, col, lg);
    ctx.save(); ctx.globalAlpha = lg; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(122, y - 7, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    text(ctx, a, 142, y, { size: 21, weight: 600, alpha: lg });
    text(ctx, b, 142, y + 22, { size: 15, color: C.mute, alpha: lg });
  });
  // ring chart
  const share = lerp(data.inopShare[Math.floor(mf) - 1], data.inopShare[Math.min(23, Math.floor(mf))], mf - Math.floor(mf));
  const rx = 1700, ry = 330, rr = 92;
  const ra = seg(t, 2, 4);
  ctx.save();
  ctx.globalAlpha = ra;
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke();
  const g = ctx.createLinearGradient(rx - rr, ry - rr, rx + rr, ry + rr);
  g.addColorStop(0, C.ember); g.addColorStop(1, '#7A7F95');
  ctx.strokeStyle = g;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(rx, ry, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share); ctx.stroke();
  ctx.restore();
  text(ctx, pct(share, 1), rx, ry + 14, { size: 44, weight: 800, align: 'center', font: 'display', alpha: ra });
  text(ctx, 'inoperative', rx, ry + 150, { size: 20, weight: 600, align: 'center', alpha: ra });
  text(ctx, 'this district · simulated', rx, ry + 176, { size: 16, align: 'center', color: C.mute, alpha: ra, font: 'mono' });
  // the real national figure
  const fa = seg(t, 20.5, 22.5);
  if (fa > 0) {
    const y0 = 580 + (1 - easeOutCubic(fa)) * 30;
    panel(ctx, 1535, y0, 330, 196, { alpha: fa });
    text(ctx, 'INDIA · REAL FIGURE', 1560, y0 + 38, { size: 14, font: 'mono', color: C.goldSoft, tracking: 2, alpha: fa });
    text(ctx, '15.37 crore', 1560, y0 + 94, { size: 46, weight: 800, font: 'display', alpha: fa });
    text(ctx, 'inoperative (26%)', 1560, y0 + 128, { size: 22, weight: 500, alpha: fa });
    source(ctx, 'Ministry of Finance,', 1560, y0 + 158, fa);
    source(ctx, 'Lok Sabha reply', 1560, y0 + 178, fa);
  }
};

// ---------------------------------------------------------------- 02 Meet Sunita
const RIB = { x0: 230, x1: 1530 };
function ribbonX(m: number) { return RIB.x0 + ((m - 1) / 23) * (RIB.x1 - RIB.x0); }

export function drawRibbon(ctx: CanvasRenderingContext2D, rec: { credits: number[]; dbt: number[]; self: number[]; attempts: number[]; failures: number[]; balance: number[] }, from: number, to: number, mu: number, xOf: (m: number) => number, alpha: number, opts: { maxBal: number; selfColor?: string; highlightSelf?: boolean; y0?: number }) {
  const y0 = opts.y0 ?? 0;
  const rows = { credits: 330 + y0, balTop: 380 + y0, balBot: 540 + y0, self: 600 + y0, auth: 668 + y0, axis: 724 + y0 };
  ctx.save();
  ctx.globalAlpha = alpha;
  // row labels
  const lab = (s: string, y: number) => text(ctx, s, xOf(from) - 30, y + 6, { size: 17, color: C.mute, align: 'right' });
  if (from === 1) {
    lab('Credits', rows.credits - 10);
    lab('Balance', (rows.balTop + rows.balBot) / 2);
    lab('Own transactions', rows.self);
    lab('Fingerprint tries', rows.auth);
  }
  // balance area
  const pts: [number, number][] = [];
  for (let m = from; m <= Math.min(to, Math.floor(mu) + 1); m++) {
    const f = m <= mu ? 1 : clamp(mu - m + 1);
    if (f <= 0) break;
    const bal = rec.balance[m - 1];
    pts.push([xOf(m), lerp(rows.balBot, rows.balTop, clamp(bal / opts.maxBal))]);
  }
  if (pts.length > 1) {
    const g = ctx.createLinearGradient(0, rows.balTop, 0, rows.balBot);
    g.addColorStop(0, 'rgba(246,185,74,0.28)');
    g.addColorStop(1, 'rgba(246,185,74,0)');
    ctx.beginPath();
    ctx.moveTo(pts[0][0], rows.balBot);
    pts.forEach((p) => ctx.lineTo(p[0], p[1]));
    ctx.lineTo(pts[pts.length - 1][0], rows.balBot);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.stroke();
  }
  for (let m = from; m <= to; m++) {
    const f = clamp(mu - m + 1);
    if (f <= 0) break;
    const x = xOf(m);
    ctx.globalAlpha = alpha * f;
    // credits
    const c = rec.credits[m - 1];
    if (c > 0) {
      const h = 10 + clamp(c / 3000) * 34;
      ctx.fillStyle = rec.dbt[m - 1] ? C.gold : C.goldSoft;
      ctx.fillRect(x - 3, rows.credits - h, 6, h);
    }
    // own transactions
    const sN = Math.min(5, rec.self[m - 1]);
    for (let k = 0; k < sN; k++) {
      ctx.fillStyle = opts.selfColor ?? C.gold;
      ctx.beginPath();
      ctx.arc(x, rows.self - k * 11 + 16, opts.highlightSelf ? 5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // auth attempts
    const fails = rec.failures[m - 1];
    const ok = Math.max(0, rec.attempts[m - 1] - fails);
    for (let k = 0; k < Math.min(4, ok + fails); k++) {
      const y = rows.auth - k * 13 + 18;
      if (k < ok) {
        ctx.strokeStyle = 'rgba(244,239,230,0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.strokeStyle = C.ember;
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(x - 4.5, y - 4.5); ctx.lineTo(x + 4.5, y + 4.5); ctx.moveTo(x + 4.5, y - 4.5); ctx.lineTo(x - 4.5, y + 4.5); ctx.stroke();
      }
    }
    if ((m - 1) % 3 === 0 || m === to) text(ctx, String(m), x, rows.axis, { size: 15, font: 'mono', color: C.mute, align: 'center' });
  }
  ctx.restore();
  hairline(ctx, xOf(from) - 14, rows.axis - 22, xOf(to) + 14, rows.axis - 22, 'rgba(255,255,255,0.08)');
  return rows;
}

export const meetSunita: SceneFn = ({ ctx, fx, t, data }) => {
  fillBg(ctx);
  const S = data.sunita;
  const si = S.i;
  const dive = easeInOutCubic(seg(t, 0.4, 5.6));
  const target: Cam = { cx: data.ax[si], cy: data.ay[si], zoom: 9 };
  const cam = camLerp(MAPCAM, target, dive);
  const mapA = 1 - 0.82 * seg(t, 6, 8.5);
  drawMap(ctx, cam, data, { alpha: mapA, month: 24 });
  drawAccounts(fx, cam, data, data.lightSetu, 24, { alpha: mapA });
  fx.flush(ctx, 0.9);
  const { s, tx, ty } = camXform(cam);
  const px = tx + data.ax[si] * s, py = ty + data.ay[si] * s;
  // her light
  const hl = seg(t, 3.5, 4.5) * (1 - seg(t, 7.5, 8.5));
  if (hl > 0) {
    glow(ctx, px, py, 80, C.ember, hl);
    ctx.save(); ctx.globalAlpha = hl; ctx.strokeStyle = C.paper; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 22 + Math.sin(t * 4) * 3, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    text(ctx, S.id, px + 40, py - 8, { size: 26, weight: 600, font: 'mono', alpha: hl });
    text(ctx, 'Illustrative synthetic account. We call her Sunita.', px + 40, py + 24, { size: 20, color: C.mute, alpha: hl });
  }
  // profile + ribbon
  const pa = seg(t, 7, 9);
  if (pa > 0) {
    text(ctx, 'Sunita', 230, 168, { size: 64, weight: 800, font: 'display', alpha: pa });
    text(ctx, '(synthetic)', 455, 168, { size: 24, color: C.mute, alpha: pa });
    let x = 230;
    for (const lab of [`Woman · ${S.age}`, `${S.occupation}`, `Village ${S.village}`, 'Pension by DBT', S.masked]) {
      x += chip(ctx, x, 222, lab, { size: 17, color: C.paper, alpha: pa, mono: lab === S.masked }) + 12;
    }
    const mu = 24 * easeInOutSine(seg(t, 9, 25.5)) + (t > 9 ? 0.6 : 0);
    const maxBal = Math.max(...S.setu.balance, 1);
    drawRibbon(ctx, S.natural, 1, 24, mu, ribbonX, pa, { maxBal });
    // onset marker
    const on = S.onset;
    const lastFailMonths: number[] = [];
    for (let m = 1; m <= 24; m++) if (S.natural.failures[m - 1] > 0) lastFailMonths.push(m);
    const third = lastFailMonths[2] ?? on - 1;
    if (on >= 1 && on <= 24 && mu > on) {
      const ma = seg(mu, on, on + 1.2);
      const x2 = ribbonX(on) - 18;
      hairline(ctx, x2, 300, x2, 700, hexA(C.ember, 0.6 * ma), 1.5, [5, 6]);
      text(ctx, 'Her own transactions stop', x2 + 10, 296, { size: 19, weight: 600, color: C.ember, alpha: ma });
    }
    if (mu > 20) {
      const ba = seg(mu, 20, 23);
      const bal = S.natural.balance[23];
      text(ctx, `₹${fmt(bal)} sitting in her account`, ribbonX(24) - 10, 362, { size: 20, weight: 600, color: C.goldSoft, align: 'right', alpha: ba });
    }
    // fingerprint glyph
    const gx = 1720, gy = 520;
    const passed = lastFailMonths.filter((m) => m <= mu).length;
    const shatterP = seg(mu, third + 0.2, third + 1.6);
    const flicker = passed > 0 && shatterP <= 0 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 10)) : 0;
    text(ctx, 'Fingerprint at the agent', gx, 380, { size: 18, color: C.mute, align: 'center', alpha: pa });
    if (shatterP <= 0) {
      glow(ctx, gx, gy, 140, passed ? C.ember : C.teal, pa * 0.7);
      icon(ctx, 'fingerprint', gx, gy, 170, passed ? C.ember : C.paper, pa * (passed ? 0.6 + 0.4 * flicker : 0.9), 1.6);
      if (passed) text(ctx, `${Math.min(passed, 3)} failed`, gx, gy + 140, { size: 22, weight: 700, color: C.ember, align: 'center', alpha: pa });
    } else {
      // shatter into wedges
      for (let k = 0; k < 10; k++) {
        const a0 = (k / 10) * Math.PI * 2, a1 = ((k + 1) / 10) * Math.PI * 2;
        const am = (a0 + a1) / 2;
        const d = easeOutCubic(shatterP) * (90 + h1(k) * 80);
        ctx.save();
        ctx.globalAlpha = pa * (1 - shatterP);
        ctx.translate(gx + Math.cos(am) * d, gy + Math.sin(am) * d + shatterP * shatterP * 60);
        ctx.rotate((h1(k + 5) - 0.5) * shatterP * 1.4);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 120, a0, a1); ctx.closePath(); ctx.clip();
        icon(ctx, 'fingerprint', 0, 0, 170, C.ember, 1, 1.6);
        ctx.restore();
      }
      shockwave(ctx, gx, gy, shatterP, C.ember, 220);
      text(ctx, 'Third failure', gx, gy + 140, { size: 22, weight: 700, color: C.ember, align: 'center', alpha: pa * (1 - seg(shatterP, 0.7, 1)) });
    }
    if (shatterP >= 1) {
      text(ctx, 'Every try fails', gx, gy + 10, { size: 26, weight: 700, color: C.ember, align: 'center', alpha: pa * seg(mu, third + 1.6, third + 2.6) });
    }
  }
};

// ---------------------------------------------------------------- 03 Same silence, different causes
const SK = { lx: 420, top: 230, bottom: 850, ltop: 330, lbottom: 750, rx: 1110, gap: 20 };
export function sankeyLayout(counts: number[]) {
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  const H = SK.bottom - SK.top;
  const LH = SK.lbottom - SK.ltop;
  const left: [number, number][] = [];
  let y = SK.ltop;
  counts.forEach((c) => { const h = (c / total) * LH; left.push([y, y + h]); y += h; });
  const avail = H - SK.gap * (counts.length - 1);
  const right: [number, number][] = [];
  y = SK.top;
  counts.forEach((c) => { const h = (c / total) * avail; right.push([y, y + h]); y += h + SK.gap; });
  return { left, right, total };
}
function bez(t: number, a: number, b: number, c: number, d: number) {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
}

export const causes: SceneFn = ({ ctx, fx, t, data, cache }) => {
  fillBg(ctx);
  const mapA = 1 - 0.85 * seg(t, 5, 10);
  drawMap(ctx, MAPCAM, data, { alpha: mapA, month: 24 });
  // healthy lights stay on the map
  drawAccounts(fx, MAPCAM, data, data.lightSetu, 24, { alpha: mapA, filter: (i) => (data.lightSetu[i * 42 + 23] === 0 ? 1 : 0) });
  const L = sankeyLayout(data.quietByCause);
  const { s, tx, ty } = camXform(MAPCAM);
  const q = cache.quietIdx;
  const flowOn = seg(t, 9, 12);
  const end = 1 - 0.7 * seg(t, 30, 32);
  for (let k = 0; k < q.length; k++) {
    const i = q[k];
    const ph = cache.phase[i];
    let c = data.cause[i];
    if (c === 6) c = 5;
    const [l0, l1] = L.left[c];
    const [r0, r1] = L.right[c];
    const lane = h1(i * 13);
    const lift = easeInOutCubic(seg(t, 1.5 + ph * 4, 6 + ph * 4));
    const mx = tx + data.ax[i] * s, my = ty + data.ay[i] * s;
    const ly = lerp(l0, l1, lane);
    let x: number, y: number;
    if (lift < 1) {
      x = bez(lift, mx, mx, SK.lx - 120, SK.lx);
      y = bez(lift, my, my - 200, ly, ly);
    } else {
      // then flow along the band to its cause
      const u = ((t - (6 + ph * 4)) * (0.09 + ph * 0.05) + ph) % 1;
      const ry = lerp(r0, r1, lane);
      const cxm = (SK.lx + SK.rx) / 2;
      x = bez(u, SK.lx, cxm, cxm, SK.rx);
      y = bez(u, ly, ly, ry, ry);
      if (flowOn <= 0) { x = SK.lx; y = ly; }
    }
    const lc = lift < 1 ? lightAt(data.lightSetu, i, 24) : [CAUSE_RGB[c][0], CAUSE_RGB[c][1], CAUSE_RGB[c][2], 0.22];
    const mixC = lift < 1 ? seg(lift, 0.6, 1) : 1;
    const r = lerp(lc[0], CAUSE_RGB[c][0], mixC), g = lerp(lc[1], CAUSE_RGB[c][1], mixC), b = lerp(lc[2], CAUSE_RGB[c][2], mixC);
    fx.pt(x, y, r, g, b, (lift < 1 ? 0.3 : 0.24) * end);
  }
  fx.flush(ctx, 0.8);
  // bands
  const bandA = seg(t, 8, 11) * end;
  if (bandA > 0) {
    for (let c = 0; c < 6; c++) {
      const [l0, l1] = L.left[c];
      const [r0, r1] = L.right[c];
      const cxm = (SK.lx + SK.rx) / 2;
      ctx.save();
      ctx.globalAlpha = bandA * 0.16;
      ctx.fillStyle = CAUSE_COLORS[c];
      ctx.beginPath();
      ctx.moveTo(SK.lx, l0);
      ctx.bezierCurveTo(cxm, l0, cxm, r0, SK.rx, r0);
      ctx.lineTo(SK.rx, r1);
      ctx.bezierCurveTo(cxm, r1, cxm, l1, SK.lx, l1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = bandA;
      ctx.fillStyle = CAUSE_COLORS[c];
      ctx.fillRect(SK.rx, r0, 8, r1 - r0);
      ctx.restore();
    }
    ctx.save(); ctx.globalAlpha = bandA; ctx.fillStyle = 'rgba(244,239,230,0.85)'; ctx.fillRect(SK.lx - 8, SK.ltop, 8, SK.lbottom - SK.ltop); ctx.restore();
  }
  const ha = seg(t, 9, 11) * end;
  text(ctx, 'Quiet accounts', SK.lx - 24, SK.ltop - 52, { size: 26, weight: 700, align: 'right', alpha: ha });
  text(ctx, `${fmt(L.total)} · month 24 · simulated`, SK.lx - 24, SK.ltop - 22, { size: 17, color: C.mute, align: 'right', alpha: ha, font: 'mono' });
  // cause labels + signatures
  const SIG = ['failures rise, then attempts stop', 'withdrawal blocked at the OTP step', 'DBT stops abruptly, no failures', 'all credits end and stay ended', "the agent's whole cluster goes dark", 'low, flat, stable'];
  for (let c = 0; c < 6; c++) {
    const a = seg(t, 12 + c * 2.1, 13.6 + c * 2.1) * end;
    if (a <= 0) continue;
    const [r0, r1] = L.right[c];
    const ym = (r0 + r1) / 2;
    const x0 = SK.rx + 36 + (1 - easeOutCubic(a)) * 30;
    icon(ctx, CAUSE_ICONS[c], x0 + 14, ym - 6, 30, CAUSE_COLORS[c], a);
    text(ctx, CAUSE_LABEL[CAUSES[c]], x0 + 44, ym, { size: 23, weight: 700, alpha: a });
    const share = data.quietByCause[c] / L.total;
    text(ctx, `${fmt(data.quietByCause[c])} · ${pct(share, 0)}`, x0 + 44, ym + 26, { size: 16, color: C.mute, alpha: a, font: 'mono' });
    // signature sparkline
    const sx0 = 1560, sw = 210, sh = 40;
    const sig = data.signatures[c];
    const pts: [number, number][] = sig.map((v, k) => [sx0 + (k / (sig.length - 1)) * sw, ym + 6 - v * sh]);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = CAUSE_COLORS[c];
    ctx.lineWidth = 2.5;
    drawPath(ctx, pts, seg(t, 12.5 + c * 2.1, 15 + c * 2.1));
    ctx.restore();
    hairline(ctx, sx0 + sw / 2, ym - sh, sx0 + sw / 2, ym + 10, hexA(C.paper, 0.18 * a), 1, [3, 4]);
    text(ctx, SIG[c], sx0, ym + 30, { size: 14, color: C.mute, alpha: a });
  }
  text(ctx, 'SIGNAL AROUND THE MONTH IT WENT QUIET', 1560, SK.top - 10, { size: 12, font: 'mono', color: C.mute, tracking: 1, alpha: seg(t, 13, 15) * end });
  // the line
  const la = seg(t, 30.5, 32);
  if (la > 0) {
    kineticText(ctx, 'Same symptom.', VW / 2, 470, seg(t, 30.5, 32.2), { size: 84, align: 'center', color: C.paper });
    kineticText(ctx, 'Different causes.', VW / 2, 572, seg(t, 31.6, 33.4), { size: 84, align: 'center', color: C.paper });
    kineticText(ctx, 'Different fixes.', VW / 2, 674, seg(t, 32.8, 34.6), { size: 84, align: 'center', color: C.goldSoft });
  }
};
