// Chapters 00 to 03, following deck slides 1 to 4.
import { clamp, easeInOutCubic, easeOutCubic, easeOutExpo, easeOutQuint, h1, lerp, seg } from '../easing';
import { Cam, camXform, chip, drawPath, fmt, glow, hairline, icon, kineticText, panel, roundRect, shockwave, text } from '../kit';
import { drawAccounts, drawMap, lightAt } from '../map';
import { C, hexA } from '../palette';
import { VW } from '../render';
import { fact, factNum } from '../../data/facts';
import type { SceneFn } from './types';
import { BX0, BX1, arrow, bounce, card, ease, header, impact, inside, para, scramble, simTag, snap, src, stageBg, sweep } from './stage';

// ---------------------------------------------------------------- 00 Title: the problem in 100 dots
const GRID = { x: 170, y: 330, step: 52, r: 17 };
const unusedDot = (k: number) => {
  // 26 of 100, scattered but fixed
  const order = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => h1(a * 13 + 5) - h1(b * 13 + 5));
  return order.indexOf(k) < Math.round(factNum('dormancy_series', 5));
};
const UNUSED = Array.from({ length: 100 }, (_, k) => unusedDot(k));
const dotXY = (k: number) => [GRID.x + (k % 10) * GRID.step, GRID.y + Math.floor(k / 10) * GRID.step] as const;

export const titleCh: SceneFn = ({ ctx, fx, t, amb, data, cache }) => {
  stageBg(ctx, amb, C.gold, 0.3);
  const n = data.n;
  const cx = VW / 2, cy = 470;
  // phase A: accounts stream in and spell 59.7 crore; phase B: they collapse into 100 dots
  const toDots = easeInOutCubic(seg(t, 3.0, 4.1));
  const tc = cache.textCount, pts = cache.textPts;
  for (let i = 0; i < n; i += 2) {
    const ph = cache.phase[i];
    const d0 = 0.15 + ph * 1.2;
    const pin = easeOutQuint(seg(t, d0, d0 + 1.3));
    if (pin <= 0) continue;
    const ang = h1(i * 3 + 1) * Math.PI * 2;
    const R = 1200 + h1(i * 3 + 2) * 600;
    const sx = cx + Math.cos(ang) * R, sy = cy + Math.sin(ang) * R * 0.7;
    const j = (i * 7919) % tc;
    let x = lerp(sx, pts[j * 2] + Math.sin(t * 2 + ph * 40) * 0.8, pin);
    let y = lerp(sy, pts[j * 2 + 1] - 40 + Math.cos(t * 1.7 + ph * 30) * 0.8, pin);
    let r = 246, g = 185, b = 74, a = 0.16 * (pin < 1 ? 1.5 : 1);
    if (toDots > 0) {
      const k = (i >> 1) % 100;
      const [dx, dy] = dotXY(k);
      const rr = Math.sqrt(h1(i * 7 + 3)) * (GRID.r - 2), aa = h1(i * 11) * 6.283 + amb * 0.4 * (UNUSED[k] ? 0 : 1);
      const swirl = Math.sin(toDots * Math.PI) * 140 * (ph - 0.5);
      x = lerp(x, dx + Math.cos(aa) * rr, toDots) + swirl;
      y = lerp(y, dy + Math.sin(aa) * rr, toDots);
      if (UNUSED[k]) {
        const f = seg(t, 4.0 + (k % 7) * 0.08, 4.6 + (k % 7) * 0.08);
        r = lerp(246, 239, f); g = lerp(185, 83, f); b = lerp(74, 80, f);
        a *= 1 - 0.35 * f;
      }
    }
    fx.pt(x, y, r, g, b, a);
  }
  fx.flush(ctx, 1.1);
  // phase A label
  const la = ease(t, 0.9, 0.4) * (1 - seg(t, 2.7, 3.1));
  if (la > 0) {
    text(ctx, 'JAN DHAN ACCOUNTS OPENED', cx, 640, { size: 26, font: 'mono', color: C.goldSoft, align: 'center', alpha: la, tracking: 8 });
    text(ctx, fact('accounts_total').display + ' · ' + fact('accounts_total').source, cx, 690, { size: 20, font: 'mono', color: C.mute, align: 'center', alpha: la });
  }
  // the 100 dots: rims and labels
  const da = ease(t, 3.9, 0.5);
  if (da > 0) {
    text(ctx, 'The problem in 100 dots', GRID.x - 20, 250, { size: 34, weight: 700, alpha: da });
    text(ctx, 'If India had 100 Jan Dhan accounts', GRID.x - 20, 286, { size: 20, color: C.mute, alpha: da });
    for (let k = 0; k < 100; k++) {
      const [x, y] = dotXY(k);
      ctx.save();
      ctx.globalAlpha = da * (UNUSED[k] ? 0.9 : 0.35);
      ctx.strokeStyle = UNUSED[k] ? C.ember : C.gold;
      ctx.lineWidth = UNUSED[k] ? 2 : 1;
      if (UNUSED[k]) ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(x, y, GRID.r + 2 + (UNUSED[k] ? Math.sin(amb * 3 + k) * 1.2 : 0), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const ly = GRID.y + 9 * GRID.step + 70;
    const unused = Math.round(factNum('dormancy_series', 5));
    ctx.save(); ctx.globalAlpha = da; ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(GRID.x, ly - 8, 9, 0, 6.283); ctx.fill(); ctx.restore();
    text(ctx, `${100 - unused} in use`, GRID.x + 20, ly, { size: 26, weight: 700, alpha: da });
    ctx.save(); ctx.globalAlpha = da; ctx.strokeStyle = C.ember; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(GRID.x + 190, ly - 8, 9, 0, 6.283); ctx.stroke(); ctx.restore();
    text(ctx, `${unused} not used in 2 years`, GRID.x + 210, ly, { size: 26, weight: 700, color: C.ember, alpha: da });
    text(ctx, `${fact('inoperative').value} crore of ${fact('accounts_aug2026').value} crore, Aug 2026`, GRID.x - 20, ly + 40, { size: 20, color: C.paper, alpha: da * 0.85 });
    src(ctx, 'inoperative', GRID.x - 20, ly + 70, da);
  }
  // right side: SETU and the bridge
  const RX = 880;
  const ta = snap(t, 5.6, 0.5);
  if (ta > 0) {
    kineticText(ctx, 'Setu', RX, 360, seg(t, 5.6, 6.4), { size: 150, weight: 800, color: C.paper });
    text(ctx, 'सेतु', RX + 400, 352, { size: 92, weight: 700, font: 'deva', color: C.gold, alpha: ta });
    text(ctx, 'the bridge between an account opened and an account used', RX + 4, 412, { size: 24, color: C.mute, alpha: ease(t, 6.2) });
  }
  // the bridge arc
  const bp = easeInOutCubic(seg(t, 6.2, 8.2));
  const B0 = [RX + 30, 690] as const, B1 = [BX1 - 40, 690] as const;
  const arc: [number, number][] = [];
  for (let k = 0; k <= 60; k++) { const u = k / 60; arc.push([lerp(B0[0], B1[0], u), B0[1] - Math.sin(u * Math.PI) * 130]); }
  if (bp > 0) {
    // pillars
    const pa = ease(t, 6.2, 0.4);
    ctx.save();
    ctx.globalAlpha = pa;
    ctx.fillStyle = hexA(C.paper, 0.15);
    ctx.fillRect(B0[0] - 6, B0[1], 12, 34);
    ctx.fillRect(B1[0] - 6, B1[1], 12, 34);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = hexA(C.gold, 0.25);
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    drawPath(ctx, arc, bp);
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 3;
    drawPath(ctx, arc, bp);
    // hangers
    ctx.strokeStyle = hexA(C.gold, 0.35);
    ctx.lineWidth = 1.5;
    for (let k = 4; k < 60; k += 4) {
      if (k / 60 > bp) break;
      ctx.beginPath(); ctx.moveTo(arc[k][0], arc[k][1]); ctx.lineTo(arc[k][0], B0[1]); ctx.stroke();
    }
    ctx.strokeStyle = hexA(C.paper, 0.3);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(B0[0], B0[1]); ctx.lineTo(lerp(B0[0], B1[0], bp), B0[1]); ctx.stroke();
    ctx.restore();
    // light travelling across the bridge
    for (let k = 0; k < 26; k++) {
      const u = (amb * 0.12 + t * 0.12 + k / 26) % 1;
      if (u > bp) continue;
      const idx = Math.floor(u * 60), f = u * 60 - idx;
      const p0 = arc[idx], p1 = arc[Math.min(60, idx + 1)];
      fx.pt(lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f), 255, 220, 150, 0.9, 2);
    }
    fx.flush(ctx, 1.2);
    text(ctx, `${fact('accounts_total').value} crore`, B0[0] - 6, B0[1] + 70, { size: 30, weight: 800, alpha: pa });
    text(ctx, 'accounts opened', B0[0] - 6, B0[1] + 98, { size: 20, color: C.mute, alpha: pa });
    const ua = ease(t, 7.8);
    text(ctx, 'Accounts actually used', B1[0] + 6, B1[1] + 70, { size: 30, weight: 800, color: C.gold, align: 'right', alpha: ua });
    text(ctx, 'the goal', B1[0] + 6, B1[1] + 98, { size: 20, color: C.mute, align: 'right', alpha: ua });
    if (t > 8.2) impact(ctx, B1[0], B1[1] - 2, seg(t, 8.2, 9.2), C.gold, 0.8);
  }
  // the deck's flow
  const flow = ['Diagnose', 'Root cause', 'Setu', 'Pilot', 'Payoff'];
  let fxp = RX + 4;
  flow.forEach((f, k) => {
    const a = bounce(t, 8.4 + k * 0.18);
    if (a <= 0) return;
    const w = chip(ctx, fxp, 488, f, { color: k === 2 ? C.gold : C.paper, size: 20, alpha: clamp(a) });
    if (k < flow.length - 1) text(ctx, '→', fxp + w + 10, 495, { size: 22, color: C.mute, alpha: clamp(a) });
    fxp += w + 44;
  });
  // KPI cards
  const kp: [string, string, string][] = [
    [`+${factNum('opened_vs_used', 0)} cr`, 'accounts opened last year', C.paper],
    [`+${factNum('opened_vs_used', 1)} cr`, 'more accounts in use', C.ember],
    [`₹${(factNum('pilot_cost', 0) / 100).toFixed(2)} cr`, 'to prove Setu in a pilot', C.gold],
  ];
  kp.forEach(([v, l, col], k) => {
    const x = RX + 4 + k * 316, y = 818;
    const p = card(ctx, x, y, 296, 104, seg(t, 9.6 + k * 0.25, 10.4 + k * 0.25), { accent: col });
    if (p <= 0) return;
    const a = inside(p);
    text(ctx, scramble(v, seg(t, 9.8 + k * 0.25, 10.8 + k * 0.25), k), x + 24, y + 52, { size: 40, weight: 800, color: col, alpha: a });
    text(ctx, l, x + 24, y + 84, { size: 20, color: C.mute, alpha: a });
  });
  src(ctx, 'opened_vs_used', RX + 4, 950, ease(t, 10.6) * 0.9);
  // keep the finished board alive
  if (t >= 11) sweep(ctx, RX, 818, BX1 - RX, 104, amb * 0.15, C.gold, 0.05);
};

// ---------------------------------------------------------------- 01 Problem
const PCAM: Cam = { cx: 520, cy: 322, zoom: 0.6 };
const PC = { x: 690, y: 478 };

export const problemCh: SceneFn = ({ ctx, fx, t, amb, data }) => {
  stageBg(ctx, amb, C.ember, 0.3);
  header(ctx, t, 'THE PROBLEM · DECK SLIDE 2', 'One in four Jan Dhan accounts is opened but not used');
  const mf = 1 + 23 * easeInOutCubic(seg(t, 0.8, 6.2));
  const { s, tx, ty } = camXform(PCAM, PC.x, PC.y);
  const ma = ease(t, 0.3, 0.6);
  drawMap(ctx, PCAM, data, { alpha: ma, month: Math.floor(mf), rails: 0.8, cx: PC.x, cy: PC.y });
  // accounts (camXform with a custom centre, so drawn here rather than with drawAccounts)
  const n = data.n;
  for (let i = 0; i < n; i++) {
    const c = lightAt(data.lightSetu, i, Math.min(mf, 24));
    fx.pt(tx + data.ax[i] * s, ty + data.ay[i] * s, c[0], c[1], c[2], c[3] * ma * 0.55);
  }
  fx.flush(ctx, 1.0);
  for (const ag of data.district.agents) {
    if (ag.goneMonth === null || ag.goneMonth < 1 || ag.goneMonth > 24) continue;
    const p = (mf - ag.goneMonth) / 2.5;
    if (p > 0 && p < 1) { shockwave(ctx, tx + ag.x * s, ty + ag.y * s, p, C.ember, 110); glow(ctx, tx + ag.x * s, ty + ag.y * s, 70, C.ember, 1 - p); }
  }
  // month HUD
  text(ctx, 'MONTH', BX0, 262, { size: 18, font: 'mono', color: C.mute, tracking: 3, alpha: ma });
  text(ctx, String(Math.floor(mf)).padStart(2, '0'), BX0, 330, { size: 70, weight: 800, font: 'display', alpha: ma });
  text(ctx, '/ 24', BX0 + 96, 330, { size: 26, color: C.mute, alpha: ma });
  const sim = data.inopShare[Math.max(0, Math.floor(mf) - 1)];
  text(ctx, `${(sim * 100).toFixed(1)}%`, BX0, 384, { size: 30, weight: 700, color: C.ember, alpha: ma });
  text(ctx, 'inoperative', BX0, 412, { size: 20, color: C.mute, alpha: ma });
  simTag(ctx, BX0, 690, ma, 'SIMULATED');
  // legend
  ([[C.gold, 'In use'], [C.ember, 'Quiet'], ['#5C6276', 'Inoperative']] as const).forEach(([col, l], k) => {
    const y = 480 + k * 34;
    ctx.save(); ctx.globalAlpha = ma; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(BX0 + 8, y - 7, 7, 0, 6.283); ctx.fill(); ctx.restore();
    text(ctx, l, BX0 + 26, y, { size: 20, color: C.paper, alpha: ma });
  });
  // Sunita reticle
  const S = data.sunita;
  const sx = tx + data.ax[S.i] * s, sy = ty + data.ay[S.i] * s;
  const ra = ease(t, 12.0, 0.4);
  if (ra > 0) {
    const rr = 26 + (1 - ra) * 60;
    ctx.save();
    ctx.strokeStyle = hexA(C.ember, ra);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, rr, 0, 6.283); ctx.stroke();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + amb * 0.6; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * (rr + 6), sy + Math.sin(a) * (rr + 6)); ctx.lineTo(sx + Math.cos(a) * (rr + 18), sy + Math.sin(a) * (rr + 18)); ctx.stroke(); }
    ctx.restore();
    glow(ctx, sx, sy, 50, C.ember, ra * (0.7 + 0.3 * Math.sin(amb * 4)));
    chip(ctx, sx + 40, sy - 34, 'Sunita', { color: C.ember, size: 20, alpha: ra });
  }

  // right column: the national picture
  const RX = 1130, RW = BX1 - RX;
  const ba = snap(t, 6.8, 0.4);
  if (ba > 0) {
    impact(ctx, RX + 130, 300, seg(t, 6.8, 7.8), C.ember, 1);
    const v = 26 * easeOutExpo(seg(t, 6.8, 7.8));
    text(ctx, `${v.toFixed(0)}%`, RX, 330, { size: 120, weight: 800, font: 'display', color: C.ember, alpha: ba, shadow: 'rgba(239,83,80,0.45)' });
    text(ctx, `${fact('inoperative').value} crore of ${fact('accounts_aug2026').value} crore`, RX + 290, 278, { size: 28, weight: 700, alpha: ba });
    text(ctx, 'Jan Dhan accounts inoperative', RX + 290, 312, { size: 22, color: C.mute, alpha: ba });
    src(ctx, 'inoperative', RX + 290, 342, ba);
  }
  const stats: [string, string, string][] = [
    [`${fact('women_share').value}%`, 'of accounts held by women', 'women_share'],
    [`${fact('villages_5km').value}%`, 'villages with a bank point within 5 km', 'villages_5km'],
    [`${fact('fi_index_prev').value} → ${fact('fi_index').value}`, 'RBI FI-Index', 'fi_index'],
    [`${fact('sdg_index').value}/100`, 'India SDG Index', 'sdg_index'],
  ];
  stats.forEach(([v, l], k) => {
    const x = RX + (k % 2) * (RW / 2 + 6), y = 380 + Math.floor(k / 2) * 112;
    const p = card(ctx, x, y, RW / 2 - 6, 100, seg(t, 7.4 + k * 0.22, 8.1 + k * 0.22), { accent: k === 0 ? C.gold : C.blue });
    if (p <= 0) return;
    const a = inside(p);
    text(ctx, v, x + 22, y + 46, { size: 34, weight: 800, alpha: a });
    text(ctx, l, x + 22, y + 76, { size: 18, color: C.mute, alpha: a, maxWidth: RW / 2 - 50 });
  });
  // opened vs in use
  const oa = ease(t, 9.6, 0.4);
  if (oa > 0) {
    const tot = factNum('accounts_aug2026'), un = factNum('inoperative'), used = tot - un;
    const y = 630, w = RW;
    text(ctx, 'Opened vs in use, crore', RX, y, { size: 22, weight: 700, alpha: oa });
    const p = easeOutExpo(seg(t, 9.7, 10.8));
    const bar = (yy: number, v: number, col: string, label: string) => {
      ctx.save(); ctx.globalAlpha = oa; ctx.fillStyle = hexA(C.paper, 0.06); roundRect(ctx, RX, yy, w, 30, 6); ctx.fill();
      ctx.fillStyle = col; roundRect(ctx, RX, yy, Math.max(8, w * (v / tot) * p), 30, 6); ctx.fill(); ctx.restore();
      text(ctx, `${label} ${(v * p).toFixed(1)}`, RX + 12, yy + 22, { size: 20, weight: 700, color: '#0B0F1C', alpha: oa });
    };
    bar(y + 18, tot, C.paper, 'Opened');
    bar(y + 58, used, C.gold, 'In use');
    // unused segment marker
    ctx.save(); ctx.globalAlpha = oa * seg(t, 10.6, 11.2); ctx.strokeStyle = C.ember; ctx.setLineDash([5, 4]); ctx.lineWidth = 2;
    roundRect(ctx, RX + w * (used / tot), y + 58, w * (un / tot), 30, 6); ctx.stroke(); ctx.restore();
    text(ctx, `Unused ${un.toFixed(1)}`, RX + w - 8, y + 80, { size: 20, weight: 700, color: C.ember, align: 'right', alpha: oa * seg(t, 10.6, 11.2) });
  }
  // Sunita's lifecycle strip
  const la = ease(t, 12.2, 0.4);
  if (la > 0) {
    const rec = S.natural;
    let fails = 0, zero = 0;
    for (let m = Math.max(1, S.onset - 5); m <= Math.min(24, S.onset + 2); m++) fails += rec.failures[m - 1];
    for (let m = S.onset; m <= 24; m++) if (rec.self[m - 1] === 0) zero++;
    const y = 760, h = 170;
    panel(ctx, BX0, y, BX1 - BX0, h, { alpha: la, tint: 'rgba(30,10,16,0.72)', stroke: hexA(C.ember, 0.35) });
    text(ctx, 'SUNITA · SYNTHETIC, A COMMON PATTERN', BX0 + 28, y + 40, { size: 18, font: 'mono', color: C.ember, alpha: la, tracking: 2 });
    simTag(ctx, BX1 - 28, y + 34, la, 'SIMULATED', 'right');
    const steps: [string, string, string, boolean][] = [
      ['Day 0', 'Account opened', 'bank', false],
      ['Every month', 'Pension credited', 'coin', false],
      [`Month ${S.onset}`, `Fingerprint fails ${fails}×`, 'fingerprint', true],
      [`${zero} months`, 'No withdrawal of her own', 'rupeeSlash', true],
      ['Month 24', 'Heading to inoperative', 'lock', true],
    ];
    const sx0 = BX0 + 60, sw = (BX1 - BX0 - 120 - 300) / 4;
    steps.forEach(([k1, k2, ic, bad], k) => {
      const a = ease(t, 12.4 + k * 0.32, 0.3);
      const x = sx0 + k * sw, yy = y + 104;
      if (k > 0) {
        ctx.save(); ctx.strokeStyle = hexA(bad ? C.ember : C.paper, 0.5 * la); ctx.lineWidth = 2; if (bad) ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(x - sw + 34, yy - 8); ctx.lineTo(x - sw + 34 + (sw - 68) * a, yy - 8); ctx.stroke(); ctx.restore();
      }
      if (a <= 0) return;
      const col = bad ? C.ember : C.gold;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = hexA(col, 0.14); ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, yy - 8, 26, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.restore();
      icon(ctx, ic as any, x, yy - 8, 28, col, a);
      text(ctx, k1, x + 40, yy - 14, { size: 20, font: 'mono', color: col, alpha: a });
      text(ctx, k2, x + 40, yy + 14, { size: 22, weight: 600, alpha: a });
      if (bad && k === 2) impact(ctx, x, yy - 8, seg(t, 13.0, 14), C.ember, 0.5);
    });
  }
  if (t > 15) sweep(ctx, BX0, 760, BX1 - BX0, 170, amb * 0.12, C.ember, 0.05);
};

// ---------------------------------------------------------------- 02 Evidence wall
const EV = { x: BX0, y: 228, gap: 22 };
const EW = (BX1 - BX0 - EV.gap * 2) / 3, EH = 344;
const cell = (k: number) => [EV.x + (k % 3) * (EW + EV.gap), EV.y + Math.floor(k / 3) * (EH + EV.gap)] as const;

export const evidenceCh: SceneFn = ({ ctx, fx, t, amb }) => {
  stageBg(ctx, amb, C.ember, 0.4);
  header(ctx, t, 'THE EVIDENCE · DECK SLIDE 3', 'Dormancy is rising again, and camps are not fixing it');
  const T0 = [0.9, 2.6, 4.2, 5.8, 7.4, 9.0];
  const cards = T0.map((a, k) => {
    const [x, y] = cell(k);
    const p = card(ctx, x, y, EW, EH, seg(t, a, a + 0.6), { accent: k === 0 || k === 1 || k === 5 ? C.ember : C.blue });
    return { x, y, p, a: inside(p), t0: a };
  });
  const title = (k: number, s: string, sub?: string) => {
    const c = cards[k];
    text(ctx, s, c.x + 26, c.y + 44, { size: 24, weight: 700, alpha: c.a, maxWidth: EW - 52 });
    if (sub) text(ctx, sub, c.x + 26, c.y + 74, { size: 18, color: C.mute, alpha: c.a, maxWidth: EW - 52 });
  };
  // 1 dormancy line
  {
    const c = cards[0];
    if (c.p > 0) {
      title(0, 'Inoperative share of Jan Dhan accounts', '% of accounts, by date');
      const vals = fact('dormancy_series').value as readonly number[];
      const labels = ['Mar 17', 'Nov 21', 'Dec 23', 'Nov 24', 'Jul 25', 'Aug 26'];
      const x0 = c.x + 50, x1 = c.x + EW - 50, y0 = c.y + 290, y1 = c.y + 110;
      const P: [number, number][] = vals.map((v, i) => [lerp(x0, x1, i / 5), lerp(y0, y1, v / 42)]);
      const lp = easeInOutCubic(seg(t, c.t0 + 0.3, c.t0 + 1.5));
      ctx.save(); ctx.globalAlpha = c.a; ctx.strokeStyle = C.ember; ctx.lineWidth = 3; ctx.shadowColor = C.ember; ctx.shadowBlur = 14; drawPath(ctx, P, lp); ctx.restore();
      P.forEach(([x, y], i) => {
        const a = c.a * seg(lp, i / 5 - 0.05, i / 5 + 0.05);
        if (a <= 0) return;
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = i === 5 ? C.ember : C.paper; ctx.beginPath(); ctx.arc(x, y, i === 5 ? 7 + Math.sin(amb * 4) * 1.5 : 5, 0, 6.283); ctx.fill(); ctx.restore();
        text(ctx, vals[i].toFixed(1), x, y - 16, { size: 20, weight: 700, align: 'center', alpha: a, color: i === 5 ? C.ember : C.paper });
        text(ctx, labels[i], x, y0 + 30, { size: 16, font: 'mono', align: 'center', color: C.mute, alpha: a });
      });
      if (lp >= 1) glow(ctx, P[5][0], P[5][1], 60, C.ember, 0.6 + 0.3 * Math.sin(amb * 4));
    }
  }
  // 2 opened vs inoperative
  {
    const c = cards[1];
    if (c.p > 0) {
      title(1, 'More opened, more went quiet', 'the same year');
      const o = factNum('opened_vs_used', 0), q = factNum('went_inoperative');
      const p = easeOutExpo(seg(t, c.t0 + 0.3, c.t0 + 1.3));
      const bw = 120, base = c.y + 262, top = c.y + 120;
      const bar = (x: number, v: number, col: string, l1: string, l2: string) => {
        const h = (base - top) * (v / 3.2) * p;
        ctx.save(); ctx.globalAlpha = c.a; const g = ctx.createLinearGradient(0, base - h, 0, base); g.addColorStop(0, col); g.addColorStop(1, hexA(col, 0.2));
        ctx.fillStyle = g; roundRect(ctx, x, base - h, bw, h, 8); ctx.fill(); ctx.restore();
        text(ctx, `+${(v * p).toFixed(2)} cr`, x + bw / 2, base - h - 14, { size: 26, weight: 800, align: 'center', color: col, alpha: c.a });
        text(ctx, l1, x + bw + 22, base - 40, { size: 20, weight: 600, alpha: c.a });
        text(ctx, l2, x + bw + 22, base - 14, { size: 18, color: C.mute, alpha: c.a });
      };
      bar(c.x + 50, o, C.paper, '', '');
      bar(c.x + 220, q, C.ember, '', '');
      text(ctx, 'opened', c.x + 110, base + 30, { size: 18, align: 'center', color: C.mute, alpha: c.a });
      text(ctx, 'inoperative', c.x + 280, base + 30, { size: 18, align: 'center', color: C.mute, alpha: c.a });
      para(ctx, 'For every 100 accounts opened, about 77 went inoperative.', c.x + 380, c.y + 170, EW - 410, { size: 20, color: C.paper, alpha: c.a * seg(t, c.t0 + 1.2, c.t0 + 1.6) });
      src(ctx, 'went_inoperative', c.x + 26, c.y + EH - 14, c.a, 'left', 16);
    }
  }
  // 3 duplicates chain
  {
    const c = cards[2];
    if (c.p > 0) {
      title(2, 'Part of it is duplicate accounts', 'why one silence is not one problem');
      const steps = ['Aadhaar linked to a newer account', 'DBT follows the newer account', 'The old account goes silent', 'Counted as inoperative'];
      steps.forEach((s, i) => {
        const a = c.a * ease(t, c.t0 + 0.4 + i * 0.25, 0.3);
        const y = c.y + 116 + i * 46;
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = i === 3 ? C.ember : C.blue; ctx.beginPath(); ctx.arc(c.x + 40, y - 7, 8, 0, 6.283); ctx.fill(); ctx.restore();
        if (i < 3) hairline(ctx, c.x + 40, y + 2, c.x + 40, y + 32, hexA(C.paper, 0.25 * a), 2);
        text(ctx, s, c.x + 62, y, { size: 20, alpha: a });
      });
      const fa = c.a * ease(t, c.t0 + 1.4);
      const [fi, pm] = fact('findex_gap').value as readonly number[];
      text(ctx, `Findex inactive ${fi}%  vs  PMJDY inoperative ${pm}%`, c.x + 26, c.y + 316, { size: 20, weight: 700, color: C.goldSoft, alpha: fa });
    }
  }
  // 4 states
  const hbars = (k: number, rows: [string, number][], max: number, col: string, unit: string) => {
    const c = cards[k];
    const p = easeOutExpo(seg(t, c.t0 + 0.3, c.t0 + 1.4));
    rows.forEach(([l, v], i) => {
      const y = c.y + 88 + i * 42;
      const w = (EW - 300) * (v / max) * p;
      text(ctx, l, c.x + 26, y + 20, { size: 20, alpha: c.a });
      ctx.save(); ctx.globalAlpha = c.a; ctx.fillStyle = hexA(col, 0.85 - i * 0.1); roundRect(ctx, c.x + 206, y + 2, Math.max(4, w), 26, 5); ctx.fill(); ctx.restore();
      text(ctx, (v * p).toFixed(1), c.x + 216 + w, y + 22, { size: 20, weight: 700, alpha: c.a });
    });
    text(ctx, unit, c.x + 26, c.y + EH - 16, { size: 16, font: 'mono', color: C.mute, alpha: c.a });
  };
  if (cards[3].p > 0) {
    const v = fact('state_share').value as readonly number[];
    title(3, `${v[0]}% of unused accounts are in 5 states`);
    hbars(3, [['Uttar Pradesh', v[1]], ['Madhya Pradesh', v[2]], ['Maharashtra', v[3]], ['Bihar', v[4]], ['West Bengal', v[5]]], 34, C.ember, '% of the state\'s accounts unused · team deck ◆');
  }
  if (cards[4].p > 0) {
    const v = fact('bank_share').value as readonly number[];
    title(4, 'Concentrated in a few public sector banks');
    hbars(4, [['Bank of India', v[0]], ['Union Bank', v[1]], ['SBI', v[2]], ['Punjab & Sind', v[3]], ['IOB', v[4]]], 34, C.blue, '% unused by bank · team deck ◆');
  }
  // 6 camps
  {
    const c = cards[5];
    if (c.p > 0) {
      title(5, 'Camps open accounts. They do not create use.');
      const p = seg(t, c.t0 + 0.3, c.t0 + 1.1);
      text(ctx, scramble(`${fact('camps').value} lakh`, p, 3), c.x + 26, c.y + 140, { size: 56, weight: 800, alpha: c.a });
      text(ctx, 'saturation camps held', c.x + 26, c.y + 174, { size: 20, color: C.mute, alpha: c.a });
      const q = ease(t, c.t0 + 1.0);
      text(ctx, `+${fact('went_inoperative').value} crore still went inoperative`, c.x + 26, c.y + 222, { size: 22, weight: 700, color: C.ember, alpha: c.a * q });
      const b = ease(t, c.t0 + 1.4);
      text(ctx, `${fact('women_no_phone').value}% of rural women own no phone`, c.x + 26, c.y + 270, { size: 20, alpha: c.a * b });
      text(ctx, `~${fact('fp_failure').value}% fingerprint failure in one study`, c.x + 26, c.y + 304, { size: 20, alpha: c.a * b });
    }
  }
  if (t > 12.4) for (let k = 0; k < 6; k++) { const [x, y] = cell(k); sweep(ctx, x, y, EW, EH, amb * 0.1 + k * 0.17, C.paper, 0.035); }
};

// ---------------------------------------------------------------- 03 Ecosystem gap
export const gapCh: SceneFn = ({ ctx, t, amb }) => {
  stageBg(ctx, amb, C.blue, 0.5);
  header(ctx, t, 'ECOSYSTEM GAP · DECK SLIDE 4', 'Every scheme acts at opening and funding. Nobody acts at use.');
  // lifecycle pipeline
  const stages: [string, string, string][] = [
    ['Opened', 'Opening targets, camps', C.paper],
    ['Funded', 'DBT credits arrive', C.paper],
    ['Used', 'No scheme pays here', C.ember],
    ['Silent 12 months', 'Bank review', C.mute],
    ['Inoperative', 'Freeze, re-KYC', C.mute],
  ];
  const y0 = 250, sw = (BX1 - BX0 - 4 * 20) / 5;
  stages.forEach(([s, sub, col], k) => {
    const x = BX0 + k * (sw + 20);
    const a = ease(t, 0.9 + k * 0.28, 0.35);
    if (a <= 0) return;
    const isGap = k === 2;
    if (isGap) {
      const ga = seg(t, 3.4, 3.8);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = C.ember;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 7]);
      ctx.lineDashOffset = -amb * 20;
      roundRect(ctx, x, y0, sw, 130, 16);
      ctx.stroke();
      ctx.fillStyle = hexA(C.ember, 0.08 + 0.06 * ga + 0.03 * Math.sin(amb * 3));
      ctx.fill();
      ctx.restore();
      if (t > 3.4) impact(ctx, x + sw / 2, y0 + 65, seg(t, 3.4, 4.4), C.ember, 0.9);
    } else {
      panel(ctx, x, y0, sw, 130, { alpha: a, r: 16 });
    }
    text(ctx, s, x + 24, y0 + 54, { size: 28, weight: 800, color: isGap ? C.ember : C.paper, alpha: a });
    text(ctx, sub, x + 24, y0 + 92, { size: 20, color: isGap ? C.ember : C.mute, alpha: a, weight: isGap ? 700 : 500 });
    if (k < 4) arrow(ctx, x + sw + 2, y0 + 65, x + sw + 18, y0 + 65, a, hexA(C.paper, 0.5), { w: 2 });
  });
  // four systems around "?"
  const CX = 470, CY = 690, R = 190;
  const sys: [string, string, any][] = [
    ['Bank', 'balance and transactions', 'bank'],
    ['NPCI', 'which account Aadhaar points to', 'card'],
    ['PFMS', 'which scheme paid, and when', 'coin'],
    ['BC agent', 'who came, whose thumb failed', 'agent'],
  ];
  const qa = snap(t, 5.0, 0.5);
  if (qa > 0) {
    text(ctx, 'Four systems, each sees one slice', BX0, 486, { size: 24, weight: 700, alpha: qa });
    ctx.save();
    ctx.globalAlpha = qa;
    ctx.strokeStyle = hexA(C.ember, 0.6);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(CX, CY, 58 + Math.sin(amb * 2.5) * 3, 0, 6.283); ctx.stroke();
    ctx.restore();
    text(ctx, '?', CX, CY + 30, { size: 84, weight: 800, align: 'center', color: C.ember, alpha: qa });
  }
  sys.forEach(([n, d, ic], k) => {
    const a = bounce(t, 5.4 + k * 0.3);
    if (a <= 0) return;
    const ang = -Math.PI / 2 + k * Math.PI / 2 + Math.PI / 4;
    const x = CX + Math.cos(ang) * R * 1.35, y = CY + Math.sin(ang) * R * 0.8;
    // dashed line toward ? that never connects
    ctx.save();
    ctx.globalAlpha = clamp(a) * 0.6;
    ctx.strokeStyle = C.mute;
    ctx.setLineDash([4, 6]);
    ctx.lineDashOffset = -amb * 12;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, CX, 0.55), lerp(y, CY, 0.55)); ctx.stroke();
    ctx.restore();
    const bw = 300, bh = 76;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(clamp(a, 0, 1.2), clamp(a, 0, 1.2));
    panel(ctx, -bw / 2, -bh / 2, bw, bh, { r: 14 });
    icon(ctx, ic, -bw / 2 + 32, 0, 28, C.teal, 1);
    text(ctx, n, -bw / 2 + 58, -6, { size: 22, weight: 700 });
    text(ctx, d, -bw / 2 + 58, 20, { size: 16, color: C.mute, maxWidth: bw - 70 });
    ctx.restore();
  });
  // three root causes → what Setu changes
  const TX = 900, TW = BX1 - TX;
  const ta = ease(t, 7.2, 0.4);
  if (ta > 0) {
    text(ctx, 'Three root causes', TX, 486, { size: 24, weight: 700, alpha: ta });
    text(ctx, 'What Setu changes', TX + 470, 486, { size: 24, weight: 700, color: C.teal, alpha: ta });
  }
  const rows: [string, string, string][] = [
    ['A blind system', 'no one joins the signals or asks why', 'Join the signals, estimate the likely cause per account'],
    ['No reason to keep using', 'nothing rewards regular use', '3 of 6 months defines regular use, the overdraft follows'],
    ['Wrong incentives', `agents earn up to about ₹${fact('bc_pay_today').value} a transaction`, '₹100 per account in use, paid after 6 months'],
  ];
  rows.forEach(([a1, a2, b], k) => {
    const y = 516 + k * 122;
    const p = card(ctx, TX, y, TW, 108, seg(t, 7.6 + k * 0.5, 8.3 + k * 0.5), { accent: C.ember });
    if (p <= 0) return;
    const a = inside(p);
    text(ctx, a1, TX + 26, y + 44, { size: 24, weight: 700, alpha: a });
    text(ctx, a2, TX + 26, y + 78, { size: 18, color: C.mute, alpha: a, maxWidth: 380 });
    const bp = ease(t, 8.2 + k * 0.5 + 0.2, 0.4);
    arrow(ctx, TX + 420, y + 54, TX + 456, y + 54, bp, C.teal, { w: 3 });
    para(ctx, b, TX + 470, y + 46, TW - 500, { size: 22, weight: 600, color: C.paper, alpha: a * bp });
  });
  // policy and rejected ideas
  const pa = ease(t, 10.6, 0.4);
  if (pa > 0) {
    chip(ctx, TX, 908, `RBI NSFI 2025-30 asks for this · due ${fact('nsfi_ii2_i3').value} (II.2, I.3)`, { color: C.gold, size: 20, alpha: pa, icon: 'book' });
  }
  const rej = ['New wallet', '*99#', 'UPI Lite', 'New card'];
  const ra = ease(t, 11.6, 0.4);
  if (ra > 0) {
    text(ctx, 'Rejected', BX0, 912, { size: 20, font: 'mono', color: C.mute, alpha: ra, tracking: 2 });
    let x = BX0 + 128;
    rej.forEach((r, k) => {
      const a = ra * ease(t, 11.6 + k * 0.15, 0.3);
      const w = chip(ctx, x, 906, r, { color: C.mute, size: 18, alpha: a, icon: 'cross' });
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = hexA(C.ember, 0.8); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 6, 906); ctx.lineTo(x + 6 + (w - 12) * ease(t, 12 + k * 0.15, 0.3), 906); ctx.stroke(); ctx.restore();
      x += w + 12;
    });
  }
  if (t > 13.5) sweep(ctx, TX, 516, TW, 352, amb * 0.12, C.teal, 0.04);
};
