// Chapters 06 to 10.
import { clamp, easeInOutCubic, easeOutBack, easeOutCubic, easeInOutSine, h1, lerp, seg, spring } from '../easing';
import { Cam, camLerp, camXform, chip, wrap, countUp, drawPath, fillBg, fmt, glow, hairline, icon, kineticText, panel, pct, roundRect, shockwave, source, text } from '../kit';
import { drawAccounts, drawMap } from '../map';
import { C, CAUSE_COLORS, CAUSE_RGB, hexA } from '../palette';
import { CAUSE_ICONS } from '../../ui/iconPaths';
import { CAUSE_LABEL, CAUSES } from '../../sim/assumptions';
import { ARM_NAMES } from '../../sim/pilot';
import { fact } from '../../data/facts';
import { MAPCAM } from './scenesA';
import type { SceneFn } from './types';

type Ctx = CanvasRenderingContext2D;
type Data = Parameters<SceneFn>[0]['data'];

function ownerPos(data: Data, owner: number, id: number): [number, number] {
  const d = data.district;
  if (owner === 1) return [d.agents[id].x, d.agents[id].y];
  if (owner === 2) return [d.shgs[id].x, d.shgs[id].y];
  return [d.branches[id].x, d.branches[id].y];
}

const SHORT_FIX = ['Iris or card + PIN', 'Card + PIN, own number', 'Re-seed at branch', 'Overdraft, with consent', 'SHG sakhi visit', 'No action'];
const RAIL = ['AePS iris · micro-ATM', 'micro-ATM card + PIN', 'Branch · NPCI mapper', 'PMJDY overdraft', 'SHG network', 'none'];

// ---------------------------------------------------------------- 06 From flag to doorstep
export const route: SceneFn = ({ ctx, fx, t, data }) => {
  fillBg(ctx);
  const S = data.sunita;
  const ag = data.district.agents[S.agentId];
  const zoomP = easeInOutCubic(seg(t, 19, 24));
  const cam = camLerp(MAPCAM, { cx: ag.x + 120, cy: ag.y + 10, zoom: 2.3 }, zoomP);
  drawMap(ctx, cam, data, { month: 25 });
  drawAccounts(fx, cam, data, data.lightSetu, 25, { alpha: 0.55 });
  const { s, tx, ty } = camXform(cam);
  const lines = data.routeLines;
  // rain of coded flags
  for (let k = 0; k < lines.length; k++) {
    const L = lines[k];
    const ax = tx + data.ax[L.i] * s, ay = ty + data.ay[L.i] * s;
    const t0 = 0.6 + h1(k * 5) * 7.5;
    const f = seg(t, t0, t0 + 0.9);
    if (f <= 0) continue;
    const c = CAUSE_RGB[L.cause];
    if (f < 1) {
      const y = lerp(ay - 500, ay, easeOutCubic(f) * f);
      fx.pt(ax, y, c[0], c[1], c[2], 0.9, 2);
      fx.pt(ax, y - 8, c[0], c[1], c[2], 0.3, 1);
    } else {
      fx.pt(ax, ay, c[0], c[1], c[2], 0.75, 2);
      // route flow
      const rp = seg(t, 9 + h1(k) * 3, 12 + h1(k) * 3);
      if (rp > 0 && L.owner) {
        const [ox, oy] = ownerPos(data, L.owner, L.ownerId);
        const px = tx + ox * s, py = ty + oy * s;
        const u = ((t * 0.5 + h1(k * 7)) % 1) * rp;
        fx.pt(lerp(ax, px, u), lerp(ay, py, u), c[0], c[1], c[2], 0.55, 1);
      }
    }
  }
  fx.flush(ctx, 0.9);
  // route lines
  const rl = seg(t, 9, 11);
  if (rl > 0) {
    ctx.save();
    ctx.lineWidth = 1;
    for (let k = 0; k < lines.length; k += 2) {
      const L = lines[k];
      if (!L.owner) continue;
      const rp = seg(t, 9 + h1(k) * 3, 12 + h1(k) * 3);
      if (rp <= 0) continue;
      const ax = tx + data.ax[L.i] * s, ay = ty + data.ay[L.i] * s;
      const [ox, oy] = ownerPos(data, L.owner, L.ownerId);
      ctx.strokeStyle = hexA(CAUSE_COLORS[L.cause], 0.22 * rl * (1 - 0.6 * zoomP));
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, tx + ox * s, rp), lerp(ay, ty + oy * s, rp)); ctx.stroke();
    }
    ctx.restore();
  }
  // impacts
  for (let k = 0; k < lines.length; k += 9) {
    const L = lines[k];
    const t0 = 0.6 + h1(k * 5) * 7.5 + 0.9;
    const p = seg(t, t0, t0 + 0.8);
    if (p > 0 && p < 1) shockwave(ctx, tx + data.ax[L.i] * s, ty + data.ay[L.i] * s, p, CAUSE_COLORS[L.cause], 18);
  }
  // the agent: Sunita's flag lands here
  const ma = seg(t, 18, 20);
  if (ma > 0) {
    const px = tx + ag.x * s, py = ty + ag.y * s;
    glow(ctx, px, py, 70, C.teal, ma * 0.6);
    ctx.save(); ctx.globalAlpha = ma; ctx.strokeStyle = C.teal; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 22 + 4 * Math.sin(t * 3), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    icon(ctx, 'agent', px, py, 26, C.paper, ma);
    chip(ctx, px, py + 52, `${S.agentName} · banking agent`, { color: C.teal, size: 16, align: 'center', alpha: ma });
  }
  // owner legend
  const la = seg(t, 12, 14) * (1 - seg(t, 18.5, 20));
  if (la > 0) {
    const b = data.live[0].route.byOwner;
    panel(ctx, 1460, 330, 400, 300, { alpha: la });
    text(ctx, 'Month 25 · routed to', 1490, 376, { size: 18, font: 'mono', color: C.mute, alpha: la });
    const rows: [string, string, number][] = [['agent', 'Banking agent visits', b.agent], ['shg', 'SHG sakhi visits', b.shg], ['bank', 'Branch: re-seed or travel', b.branch]];
    rows.forEach(([ic, lab, v], k) => {
      const y = 430 + k * 64;
      icon(ctx, ic as any, 1506, y - 8, 28, k === 0 ? C.teal : k === 1 ? C.goldSoft : C.blue, la);
      text(ctx, lab, 1540, y, { size: 20, weight: 600, alpha: la });
      text(ctx, fmt(v), 1830, y, { size: 22, weight: 700, font: 'mono', align: 'right', alpha: la });
    });
    text(ctx, 'line colour = likely cause', 1490, 606, { size: 15, color: C.mute, alpha: la });
  }
  // phone work list
  const pa = easeOutCubic(seg(t, 21, 23.5));
  if (pa > 0) {
    const X = 1300, Y = 120 + (1 - pa) * 40, W = 500, H = 800;
    ctx.save();
    ctx.globalAlpha = pa;
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 60;
    roundRect(ctx, X, Y, W, H, 48); ctx.fillStyle = '#0A0F20'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.stroke();
    ctx.restore();
    text(ctx, '9:41', X + 40, Y + 46, { size: 16, weight: 600, alpha: pa });
    text(ctx, 'BC DEVICE APP (EXISTING)', X + W - 40, Y + 46, { size: 12, font: 'mono', color: C.mute, align: 'right', alpha: pa, tracking: 1 });
    text(ctx, 'Setu work list', X + 36, Y + 100, { size: 30, weight: 800, font: 'display', alpha: pa });
    text(ctx, `${S.agentName} · ${S.agentCode} · month ${S.visitMonth}`, X + 36, Y + 130, { size: 17, color: C.mute, alpha: pa });
    // capacity
    const cap = S.capacity, load = Math.min(cap, S.load);
    const cp = seg(t, 24, 28);
    text(ctx, `Visits this month  ${Math.round(load * cp)} / ${cap}`, X + 36, Y + 172, { size: 16, font: 'mono', alpha: pa });
    ctx.save(); ctx.globalAlpha = pa; ctx.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(ctx, X + 36, Y + 184, W - 72, 10, 5); ctx.fill();
    ctx.fillStyle = C.teal; roundRect(ctx, X + 36, Y + 184, (W - 72) * (load / cap) * cp, 10, 5); ctx.fill(); ctx.restore();
    S.worklist.slice(0, 7).forEach((w, k) => {
      const ra = easeOutCubic(seg(t, 23.5 + k * 0.7, 24.5 + k * 0.7)) * pa;
      if (ra <= 0) return;
      const y = Y + 216 + k * 76 + (1 - ra) * 16;
      ctx.save(); ctx.globalAlpha = ra;
      roundRect(ctx, X + 24, y, W - 48, 68, 14);
      ctx.fillStyle = w.isSunita ? 'rgba(246,185,74,0.12)' : 'rgba(255,255,255,0.04)'; ctx.fill();
      ctx.strokeStyle = w.isSunita ? hexA(C.gold, 0.8 * (0.7 + 0.3 * Math.sin(t * 4))) : 'rgba(255,255,255,0.08)'; ctx.lineWidth = w.isSunita ? 2 : 1; ctx.stroke();
      ctx.restore();
      text(ctx, String(k + 1), X + 50, y + 41, { size: 18, font: 'mono', color: C.mute, alpha: ra });
      icon(ctx, CAUSE_ICONS[w.cause], X + 86, y + 34, 24, CAUSE_COLORS[w.cause], ra);
      text(ctx, w.isSunita ? 'Sunita (synthetic)' : w.id, X + 112, y + 28, { size: 16, weight: 600, font: w.isSunita ? 'body' : 'mono', alpha: ra });
      text(ctx, `${w.village} · ${CAUSE_LABEL[CAUSES[w.cause]]}`, X + 112, y + 52, { size: 14, color: C.mute, alpha: ra, maxWidth: 190 });
      chip(ctx, X + W - 40, y + 34, RAIL[w.cause], { color: w.cause === 0 || w.cause === 1 ? C.teal : CAUSE_COLORS[w.cause], size: 12, align: 'right', alpha: ra });
    });
    const sw = S.worklist.find((w) => w.isSunita);
    const da = seg(t, 30, 32) * pa;
    if (sw && da > 0) {
      const fl = wrap(ctx, sw.fix, 420, 20, 600);
      const rl2 = wrap(ctx, `Rail: ${sw.rail}`, 420, 17, 500);
      const PH = 150 + fl.length * 28 + rl2.length * 24;
      const PY = Y + 690 - PH;
      panel(ctx, X - 510, PY, 480, PH, { alpha: da, glow: 'rgba(246,185,74,0.18)' });
      text(ctx, 'SUNITA · SUGGESTED FIX', X - 480, PY + 42, { size: 14, font: 'mono', color: C.goldSoft, alpha: da, tracking: 1.5 });
      fl.forEach((l, j) => text(ctx, l, X - 480, PY + 78 + j * 28, { size: 20, weight: 600, alpha: da }));
      let yy = PY + 78 + fl.length * 28 + 10;
      text(ctx, `Likely reason: ${CAUSE_LABEL[CAUSES[sw.cause]]}`, X - 480, yy, { size: 17, color: C.mute, alpha: da });
      yy += 28;
      rl2.forEach((l, j) => text(ctx, l, X - 480, yy + j * 24, { size: 17, color: C.teal, alpha: da }));
      text(ctx, 'Explain, ask, and only then act.', X - 480, yy + rl2.length * 24 + 8, { size: 16, color: C.mute, alpha: da });
    }
    text(ctx, 'A work list inside the agent’s existing BC device or app. Not a new app.', X + W / 2, Y + H + 34, { size: 16, color: C.mute, align: 'center', alpha: pa });
  }
};

// ---------------------------------------------------------------- 07 Sunita's visit
export const visit: SceneFn = ({ ctx, fx, t, data }) => {
  fillBg(ctx);
  const S = data.sunita;
  const IX = 520, IY = 400;
  const ia = seg(t, 0.3, 1.5) * (1 - seg(t, 8.8, 10.2));
  // iris scanner
  if (ia > 0) {
    const ok = seg(t, 5.2, 5.8);
    const ringCol = ok > 0 ? C.green : C.teal;
    for (let k = 0; k < 4; k++) {
      const r = 70 + k * 34;
      const rot = t * (k % 2 ? -0.8 : 0.6) * (1 + k * 0.3);
      ctx.save();
      ctx.globalAlpha = ia * (0.9 - k * 0.15);
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = k === 0 ? 3 : 2;
      ctx.setLineDash(k === 1 ? [4, 10] : k === 2 ? [30, 14, 4, 14] : k === 3 ? [80, 30] : []);
      ctx.beginPath(); ctx.arc(IX, IY, r, rot, rot + Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    glow(ctx, IX, IY, 260, ringCol, ia * 0.5);
    icon(ctx, 'iris', IX, IY, 110, C.paper, ia, 1.6);
    if (ok <= 0) {
      const sy = IY - 150 + ((t * 0.9) % 1) * 300;
      ctx.save(); ctx.globalAlpha = ia * 0.8;
      const g = ctx.createLinearGradient(0, sy - 30, 0, sy + 4);
      g.addColorStop(0, 'rgba(53,208,186,0)'); g.addColorStop(1, 'rgba(53,208,186,0.6)');
      ctx.fillStyle = g; ctx.fillRect(IX - 170, sy - 30, 340, 34);
      ctx.fillStyle = C.teal; ctx.fillRect(IX - 170, sy, 340, 2);
      ctx.restore();
    }
    text(ctx, 'IRIS AUTHENTICATION · AePS', IX, IY + 230, { size: 18, font: 'mono', color: C.mute, align: 'center', alpha: ia, tracking: 2 });
    if (ok <= 0) text(ctx, 'Scanning' + '...'.slice(0, 1 + (Math.floor(t * 3) % 3)), IX, IY + 268, { size: 24, weight: 600, align: 'center', alpha: ia });
    else chip(ctx, IX, IY + 262, 'Matched · authenticated', { color: C.green, icon: 'check', size: 20, align: 'center', alpha: ia * easeOutBack(ok) });
    if (ok > 0) shockwave(ctx, IX, IY, seg(t, 5.2, 6.6), C.green, 260);
  }
  // receipt
  const ra = easeOutCubic(seg(t, 6.6, 8));
  if (ra > 0) {
    const mv = easeInOutCubic(seg(t, 9, 11));
    const x = lerp(860, 160, mv), y = lerp(250 - (1 - ra) * 20, 150, mv);
    panel(ctx, x, y, 620, 230, { alpha: ra, glow: 'rgba(246,185,74,0.25)' });
    text(ctx, 'PENSION WITHDRAWN', x + 36, y + 52, { size: 15, font: 'mono', color: C.goldSoft, tracking: 2, alpha: ra });
    text(ctx, '₹1,000', x + 36, y + 120, { size: 64, weight: 800, font: 'display', alpha: ra });
    chip(ctx, x + 36, y + 176, 'Approved by Sunita herself', { color: C.gold, icon: 'check', size: 18, alpha: ra });
    text(ctx, 'iris at the agent · AePS', x + 584, y + 52, { size: 15, color: C.mute, align: 'right', alpha: ra });
  }
  // compact ribbon months 19..42
  const ba = seg(t, 9, 10.5);
  if (ba > 0) {
    const x0 = 160, x1 = 1180, m0 = 19, m1 = 42;
    const xOf = (m: number) => x0 + ((m - m0) / (m1 - m0)) * (x1 - x0);
    const mu = 24 + 18 * easeInOutSine(seg(t, 10, 21));
    const rec = S.setu;
    const yS = 760, yB0 = 700, yB1 = 590;
    const maxB = Math.max(...rec.balance.slice(m0 - 1), 1);
    text(ctx, 'Sunita\u2019s account, month by month', x0, 560, { size: 17, color: C.mute, alpha: ba });
    hairline(ctx, xOf(25) - 20, 570, xOf(25) - 20, 800, hexA(C.teal, 0.6 * ba), 1.5, [5, 5]);
    text(ctx, 'Setu goes live', xOf(25) - 12, 588, { size: 15, color: C.teal, alpha: ba });
    const pts: [number, number][] = [];
    for (let m = m0; m <= Math.min(m1, Math.floor(mu)); m++) pts.push([xOf(m), lerp(yB0, yB1, rec.balance[m - 1] / maxB)]);
    ctx.save(); ctx.globalAlpha = ba * 0.7; ctx.strokeStyle = hexA(C.gold, 0.6); ctx.lineWidth = 2; drawPath(ctx, pts, 1); ctx.restore();
    if (pts.length && mu > 27) text(ctx, 'balance', pts[pts.length - 1][0] + 10, pts[pts.length - 1][1] + 5, { size: 14, color: C.mute, alpha: ba });
    text(ctx, 'each dot = one transaction she made herself', x0, 870, { size: 15, color: C.mute, alpha: ba });
    for (let m = m0; m <= m1; m++) {
      const f = clamp(mu - m + 1);
      if (f <= 0) break;
      const x = xOf(m);
      const n = Math.min(5, rec.self[m - 1]);
      for (let k = 0; k < n; k++) {
        const after = m >= S.visitMonth;
        if (after) glow(ctx, x, yS - k * 14, 16, C.gold, f * ba * 0.8);
        ctx.save(); ctx.globalAlpha = f * ba; ctx.fillStyle = after ? C.goldSoft : C.gold; ctx.beginPath(); ctx.arc(x, yS - k * 14, after ? 5.5 : 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      if (rec.failures[m - 1] > 0) icon(ctx, 'cross', x, yS + 34, 12, C.ember, f * ba, 2.6);
      if ((m - m0) % 3 === 0) text(ctx, String(m), x, 840, { size: 14, font: 'mono', color: C.mute, align: 'center', alpha: ba });
    }
    // 3 of 6 counter
    const cm = Math.min(42, Math.max(25, Math.floor(mu)));
    let c6 = 0;
    for (let m = cm - 5; m <= cm; m++) if (rec.self[m - 1] > 0) c6++;
    const CX = 1320, CY = 600;
    text(ctx, 'Meaningful use', CX, CY - 40, { size: 24, weight: 700, alpha: ba });
    text(ctx, 'a month counts only if she started and approved a transaction herself', CX, CY - 12, { size: 15, color: C.mute, alpha: ba, maxWidth: 520 });
    for (let k = 0; k < 6; k++) {
      const m = cm - 5 + k;
      const on = rec.self[m - 1] > 0;
      ctx.save(); ctx.globalAlpha = ba;
      roundRect(ctx, CX + k * 62, CY + 16, 52, 52, 12);
      ctx.fillStyle = on ? hexA(C.gold, 0.85) : 'rgba(255,255,255,0.06)'; ctx.fill();
      ctx.strokeStyle = on ? C.gold : 'rgba(255,255,255,0.15)'; ctx.stroke();
      ctx.restore();
      if (on) icon(ctx, 'check', CX + k * 62 + 26, CY + 42, 26, '#1a1205', ba, 3);
      text(ctx, String(m), CX + k * 62 + 26, CY + 92, { size: 13, font: 'mono', color: C.mute, align: 'center', alpha: ba });
    }
    const inUse = c6 >= 3;
    text(ctx, `${c6} of 6`, CX, CY + 150, { size: 44, weight: 800, font: 'display', color: inUse ? C.goldSoft : C.paper, alpha: ba });
    chip(ctx, CX + 150, CY + 136, inUse ? 'In use' : 'Not yet', { color: inUse ? C.green : C.mute, icon: inUse ? 'check' : undefined, size: 18, alpha: ba });
    // her light on the map turns gold
    const lx = 1760, ly = CY + 120;
    const la = inUse ? seg(t, 12, 14) : 0;
    glow(ctx, lx, ly, 90 + 50 * la, inUse ? C.gold : C.ember, ba * (0.6 + 0.4 * la));
    if (la > 0 && la < 1) shockwave(ctx, lx, ly, la, C.gold, 120);
    fx.pt(lx, ly, inUse ? 255 : 239, inUse ? 210 : 83, inUse ? 120 : 80, 2.5 * ba, 2);
    fx.flush(ctx, 1);
    text(ctx, 'her light', lx, ly + 70, { size: 14, color: C.mute, align: 'center', alpha: ba });
  }
  // fix-match inset
  const fa = seg(t, 18.5, 20);
  if (fa > 0) {
    const X = 1240, Y = 150, W = 600;
    panel(ctx, X, Y, W, 300, { alpha: fa });
    text(ctx, 'Why the cause matters', X + 32, Y + 50, { size: 24, weight: 700, alpha: fa });
    text(ctx, 'chance a visit brings the account back · simulated', X + 32, Y + 80, { size: 15, color: C.mute, alpha: fa });
    const ms = data.matchSuccess;
    const rows: [string, number, string][] = [
      ['Fix matches the cause (iris, card + PIN)', ms.matched, C.green],
      ['Wrong fix (face scan, a visit to motivate)', ms.mismatched, C.ember],
    ];
    rows.forEach(([lab, v, col], k) => {
      const y = Y + 130 + k * 82;
      const p = easeOutCubic(seg(t, 19.5 + k * 1.2, 21.5 + k * 1.2));
      text(ctx, lab, X + 32, y, { size: 18, weight: 600, alpha: fa });
      ctx.save(); ctx.globalAlpha = fa; ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(X + 32, y + 14, 440, 22);
      ctx.fillStyle = col; ctx.fillRect(X + 32, y + 14, 440 * v * p, 22); ctx.restore();
      text(ctx, pct(v * p, 0), X + 490, y + 33, { size: 22, weight: 700, font: 'mono', alpha: fa });
      icon(ctx, k === 0 ? 'check' : 'cross', X + 566, y + 25, 22, col, fa * p, 2.6);
    });
    text(ctx, `over ${fmt(ms.matchedN)} matched and ${fmt(ms.mismatchedN)} mismatched visits in the simulation`, X + 32, Y + 280, { size: 14, color: C.mute, alpha: fa });
  }
};

// ---------------------------------------------------------------- 08 Who answers for it
export const accountability: SceneFn = ({ ctx, t, data }) => {
  fillBg(ctx);
  const a = seg(t, 0.5, 2);
  const X = 110, Y = 150, W = 1010;
  panel(ctx, X, Y, W, 790, { alpha: a });
  text(ctx, 'SLBC scorecard', X + 36, Y + 54, { size: 30, weight: 800, font: 'display', alpha: a });
  text(ctx, 'Net Active Account Growth since go-live · demo district · simulated', X + 36, Y + 86, { size: 16, color: C.mute, alpha: a });
  const cols = [['Bank', 36], ['Block', 120], ['Gender', 290], ['In use, m24', 410], ['Now, m42', 545], ['Net growth', 675], ['Trend', 800], ['No Setu', 905]] as [string, number][];
  cols.forEach(([c, x]) => text(ctx, c, X + x, Y + 134, { size: 15, font: 'mono', color: C.mute, alpha: a }));
  hairline(ctx, X + 24, Y + 146, X + W - 24, Y + 146, hexA(C.paper, 0.1 * a));
  const rows = data.scorecard;
  const mx = Math.max(...rows.map((r) => Math.max(...r.series)), 1);
  rows.forEach((r, k) => {
    const ra = easeOutCubic(seg(t, 1.5 + k * 0.28, 2.4 + k * 0.28)) * a;
    if (ra <= 0) return;
    const y = Y + 182 + k * 37;
    const women = r.gender === 'Women';
    if (women) { ctx.save(); ctx.globalAlpha = ra * 0.5; ctx.fillStyle = 'rgba(246,185,74,0.05)'; ctx.fillRect(X + 24, y - 25, W - 48, 35); ctx.restore(); }
    const cp = seg(t, 4 + k * 0.15, 8 + k * 0.15);
    text(ctx, r.bank, X + 36, y, { size: 17, font: 'mono', alpha: ra });
    text(ctx, data.district.blocks[r.block].name, X + 120, y, { size: 17, alpha: ra });
    text(ctx, r.gender, X + 290, y, { size: 17, color: women ? C.goldSoft : C.paper, alpha: ra });
    text(ctx, fmt(r.base), X + 410, y, { size: 17, font: 'mono', alpha: ra });
    text(ctx, fmt(Math.round(lerp(r.base, r.now, cp))), X + 545, y, { size: 17, font: 'mono', alpha: ra });
    const g = Math.round(r.naag * easeOutCubic(cp));
    text(ctx, (g >= 0 ? '+' : '') + fmt(g), X + 675, y, { size: 18, weight: 700, font: 'mono', color: g >= 0 ? C.green : C.ember, alpha: ra });
    const pts = r.series.map((v, j) => [X + 800 + (j / (r.series.length - 1)) * 80, y - 6 - (v / mx) * 20] as [number, number]);
    ctx.save(); ctx.globalAlpha = ra; ctx.strokeStyle = women ? C.gold : C.teal; ctx.lineWidth = 2; drawPath(ctx, pts, cp); ctx.restore();
    const cf = data.scorecardCf[k];
    text(ctx, (cf.naag >= 0 ? '+' : '') + fmt(cf.naag), X + 905, y, { size: 16, font: 'mono', color: C.mute, alpha: ra * cp });
  });
  // ledger
  const la = seg(t, 12, 13.5);
  if (la > 0) {
    const LX = 1170, LY = 150, LW = 640;
    panel(ctx, LX, LY, LW, 790, { alpha: la });
    text(ctx, 'Agent ledger', LX + 36, LY + 54, { size: 30, weight: 800, font: 'display', alpha: la });
    const ag = data.district.agents[data.ledger.agentId];
    text(ctx, `${data.ledger.agentName} · ${ag.code} · ₹100 per account brought into use`, LX + 36, LY + 86, { size: 16, color: C.mute, alpha: la });
    text(ctx, 'released only after 3 of 6 months of her own use', LX + 36, LY + 110, { size: 16, color: C.mute, alpha: la });
    const entries = data.ledger.entries;
    let released = 0, shown = 0;
    // one pile of coins per month: payouts land in the month the account reaches 3 of 6
    const baseY = LY + 720, colW = 31, x0c = LX + 60;
    const perMonth = new Array(18).fill(0);
    entries.forEach((e) => { perMonth[Math.max(0, Math.min(17, e.month - 25))]++; });
    const step = Math.min(9, 330 / Math.max(1, ...perMonth));
    const filled = new Array(18).fill(0);
    entries.forEach((e, k) => {
      const mi = Math.max(0, Math.min(17, e.month - 25));
      const te = 13.5 + (mi / 17) * 8.5 + (filled[mi] / Math.max(1, perMonth[mi])) * 0.45;
      const slot = filled[mi]++;
      const p = seg(t, te, te + 0.5);
      if (p <= 0) return;
      shown++;
      released += 100;
      const x = x0c + mi * colW, y = baseY - slot * step;
      const yy = lerp(y - 160, y, easeOutCubic(p));
      ctx.save(); ctx.globalAlpha = la * clamp(p * 3);
      ctx.fillStyle = e.status === 'back-check passed' ? '#FFF1C9' : C.gold;
      ctx.beginPath(); ctx.ellipse(x, yy, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(110,70,10,0.9)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
      void k;
    });
    for (let mi = 0; mi < 18; mi += 3) text(ctx, String(25 + mi), x0c + mi * colW, baseY + 34, { size: 15, font: 'mono', color: C.mute, align: 'center', alpha: la });
    text(ctx, 'month paid', x0c + 17 * colW, baseY + 64, { size: 15, font: 'mono', color: C.mute, align: 'right', alpha: la });
    const span = 0;
    void span;
    text(ctx, `₹${fmt(released)}`, LX + 36, LY + 200, { size: 56, weight: 800, font: 'display', color: C.goldSoft, alpha: la });
    text(ctx, `released · ${shown} accounts reached 3 of 6`, LX + 36, LY + 236, { size: 17, color: C.mute, alpha: la });
    const bc = entries.filter((e) => e.status === 'back-check passed').length;
    chip(ctx, LX + 36, LY + 284, `${bc} random back-checks passed (pale coins)`, { color: C.goldSoft, icon: 'check', size: 15, alpha: la * seg(t, 20, 21) });
    // held payout
    const ha = seg(t, 22.5, 24);
    if (ha > 0 && data.ledger.held.length) {
      const hx = LX + LW - 90, hy = LY + 200;
      const drop = easeOutCubic(seg(t, 22.5, 23.4));
      ctx.save(); ctx.globalAlpha = la * ha;
      ctx.fillStyle = 'rgba(239,83,80,0.15)';
      ctx.beginPath(); ctx.ellipse(hx, lerp(hy - 120, hy, drop), 30, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.ember; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]); ctx.stroke();
      ctx.restore();
      text(ctx, '₹100', hx, lerp(hy - 114, hy + 6, drop), { size: 14, weight: 700, color: C.ember, align: 'center', alpha: la * ha });
      chip(ctx, hx + 50, hy + 110, 'Held · back-check', { color: C.ember, icon: 'shield', size: 16, align: 'right', alpha: la * seg(t, 23.5, 24.5) });
      text(ctx, `Agent ${data.ledger.heldAgent}: many tiny same-day self transactions`, LX + LW - 36, hy + 150, { size: 15, color: C.mute, align: 'right', alpha: la * seg(t, 24, 25) });
    }
  }
};

// ---------------------------------------------------------------- 09 Prove it first
export const pilot: SceneFn = ({ ctx, t, data }) => {
  fillBg(ctx);
  const P = data.pilot;
  const armCols = [C.mute, C.teal, C.blue];
  const a = seg(t, 0.4, 1.6);
  text(ctx, '40 agent areas, randomised into 3 arms', 140, 170, { size: 30, weight: 800, font: 'display', alpha: a });
  text(ctx, 'simulated pilot on the demo district, illustrating the design', 140, 204, { size: 17, color: C.mute, alpha: a });
  const counters = [0, 0, 0];
  P.arms.forEach((arm, k) => {
    const gx = 200 + (k % 8) * 82, gy = 330 + Math.floor(k / 8) * 82;
    const slot = counters[arm]++;
    const tx = 190 + arm * 260 + (slot % 3) * 70, ty = 330 + Math.floor(slot / 3) * 70;
    const sp = clamp(spring(Math.max(0, t - 2.2 - h1(k) * 2.2) / 1.6, 2.2, 4.5), -0.2, 1.2);
    const x = lerp(gx, tx, sp), y = lerp(gy, ty, sp);
    const col = sp > 0.3 ? armCols[arm] : C.paper;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = hexA(col === C.mute ? '#8B93A7' : col, 0.16);
    ctx.strokeStyle = col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    text(ctx, data.district.agents[k].code, x, y + 5, { size: 13, font: 'mono', align: 'center', alpha: a });
  });
  const la = seg(t, 5.5, 7);
  ARM_NAMES.forEach((n, arm) => {
    const words = n.replace(' (comparison)', '');
    text(ctx, words, 250 + arm * 260, 290, { size: 17, weight: 700, align: 'center', color: armCols[arm] === C.mute ? C.paper : armCols[arm], alpha: la, maxWidth: 240 });
    if (arm === 0) text(ctx, 'comparison', 250, 268, { size: 13, font: 'mono', color: C.mute, align: 'center', alpha: la });
  });
  // chart
  const ca = seg(t, 8, 9.5);
  if (ca > 0) {
    const X = 1010, Y = 250, W = 760, H = 430;
    panel(ctx, X - 50, Y - 80, W + 100, H + 170, { alpha: ca });
    text(ctx, 'Women’s own use of their accounts', X, Y - 30, { size: 24, weight: 700, alpha: ca });
    text(ctx, 'share of at-risk women in meaningful use · 95% cluster-bootstrap bands, 500 resamples', X, Y - 4, { size: 14, color: C.mute, alpha: ca });
    const months = P.months;
    const maxY = Math.max(...P.series.map((s) => Math.max(...s.hi)), 0.1) * 1.1;
    const xm = (k: number) => X + (k / (months.length - 1)) * W;
    const ym = (v: number) => Y + 30 + H - 30 - (v / maxY) * (H - 30);
    for (let g = 0; g <= 4; g++) {
      const v = (g / 4) * maxY;
      hairline(ctx, X, ym(v), X + W, ym(v), hexA(C.paper, 0.06 * ca));
      text(ctx, pct(v, 0), X - 10, ym(v) + 5, { size: 13, font: 'mono', color: C.mute, align: 'right', alpha: ca });
    }
    const draw = easeInOutSine(seg(t, 9.5, 19));
    const kmax = draw * (months.length - 1);
    P.series.forEach((s, arm) => {
      const col = armCols[arm];
      ctx.save(); ctx.globalAlpha = ca * 0.18; ctx.fillStyle = col === C.mute ? '#8B93A7' : col;
      ctx.beginPath();
      for (let k = 0; k <= kmax; k++) (k ? ctx.lineTo : ctx.moveTo).call(ctx, xm(k), ym(s.hi[k]));
      for (let k = Math.floor(kmax); k >= 0; k--) ctx.lineTo(xm(k), ym(s.lo[k]));
      ctx.closePath(); ctx.fill(); ctx.restore();
      const pts = s.mean.map((v, k) => [xm(k), ym(v)] as [number, number]);
      ctx.save(); ctx.globalAlpha = ca; ctx.strokeStyle = col; ctx.lineWidth = 3; drawPath(ctx, pts, draw); ctx.restore();
      if (draw > 0.98) text(ctx, `${pct(s.mean[s.mean.length - 1], 0)}`, xm(months.length - 1) + 12, ym(s.mean[s.mean.length - 1]) + 6, { size: 17, weight: 700, font: 'mono', color: col, alpha: ca });
    });
    for (let k = 0; k < months.length; k += 3) text(ctx, String(months[k]), xm(k), Y + H + 30, { size: 13, font: 'mono', color: C.mute, align: 'center', alpha: ca });
    text(ctx, 'month', X + W, Y + H + 54, { size: 13, font: 'mono', color: C.mute, align: 'right', alpha: ca });
  }
  // power calculator + stop rule
  const pa = seg(t, 18.5, 20);
  if (pa > 0) {
    const X = 140, Y = 680;
    panel(ctx, X, Y, 760, 250, { alpha: pa });
    text(ctx, 'Is the real pilot big enough?', X + 32, Y + 50, { size: 22, weight: 700, alpha: pa });
    const pw = data.power;
    text(ctx, `${pw.areas} areas · ${pw.arms} arms · ~${pw.m} at-risk accounts each · p = ${pw.p} · ICC ${pw.icc}`, X + 32, Y + 86, { size: 17, font: 'mono', color: C.paper, alpha: pa });
    text(ctx, `design effect 1 + (m − 1) × ICC = ${pw.deff.toFixed(2)}`, X + 32, Y + 118, { size: 16, font: 'mono', color: C.mute, alpha: pa });
    text(ctx, 'MDE ≈', X + 32, Y + 190, { size: 28, weight: 600, alpha: pa });
    text(ctx, `${(pw.mde * 100).toFixed(1)} pp`, X + 128, Y + 194, { size: 56, weight: 800, font: 'display', color: C.goldSoft, alpha: pa });
    text(ctx, 'α = 0.05, power 0.8', X + 400, Y + 190, { size: 16, font: 'mono', color: C.mute, alpha: pa });
    source(ctx, 'Team assumptions · pilot_power', X + 32, Y + 230, pa);
    const sa = seg(t, 21.5, 22.5);
    if (sa > 0) {
      const scale = P.verdict === 'Scale';
      const best = P.diff.reduce((m, d) => (d.mean > m.mean ? d : m), P.diff[0]);
      chip(ctx, 1010, 790, scale ? 'Stop rule: Scale' : 'Stop rule: Stop', { color: scale ? C.green : C.ember, icon: scale ? 'check' : 'cross', size: 26, alpha: easeOutBack(sa) });
      text(ctx, `Best arm vs comparison: +${(best.mean * 100).toFixed(1)} pp (95% band ${(best.lo * 100).toFixed(1)} to ${(best.hi * 100).toFixed(1)})`, 1010, 860, { size: 17, color: C.paper, alpha: sa });
      text(ctx, 'Rule: if women’s own use doesn’t rise against the comparison arm, it doesn’t scale.', 1010, 890, { size: 16, color: C.mute, alpha: sa });
    }
  }
};

// ---------------------------------------------------------------- 10 Scale and close
export const close: SceneFn = ({ ctx, fx, t, data, cache }) => {
  fillBg(ctx);
  const fa = seg(t, 0.3, 1.5) * (1 - seg(t, 8.8, 10));
  if (fa > 0) {
    const vals = [2.26, 1.81, 0.9, 0.18];
    const labs = ['go quiet each year', 'after removing duplicates', 'reached by Setu', 'kept in use'];
    const disp = ['2.26 cr', '1.81 cr', '0.90 cr', '18 lakh'];
    const gx = [260, 760, 1260, 1700];
    const H0 = 460;
    const hs = vals.map((v) => H0 * Math.sqrt(v / vals[0]));
    const cy = 520;
    const sp = (x: number) => {
      for (let k = 0; k < 3; k++) if (x <= gx[k + 1]) { const f = (x - gx[k]) / (gx[k + 1] - gx[k]); return lerp(hs[k], hs[k + 1], easeInOutCubic(f)); }
      return hs[3];
    };
    const flow = seg(t, 0.5, 2.5);
    for (let k = 0; k < 4200; k++) {
      const lane = h1(k * 3) - 0.5;
      const u = (t * (0.07 + h1(k * 3 + 1) * 0.05) + h1(k * 3 + 2)) % 1;
      const x = lerp(gx[0] - 120, gx[3] + 60, u);
      const h = sp(Math.max(gx[0], x));
      // a particle survives a gate only if its lane fits the next height
      if (Math.abs(lane) * hs[0] > h / 2 + 2) {
        const lostAt = gx.findIndex((g, j) => j > 0 && Math.abs(lane) * hs[0] > hs[j] / 2);
        const gxL = gx[Math.max(1, lostAt)];
        if (x > gxL - 60) continue;
      }
      const y = cy + lane * Math.min(h, hs[0]) * (Math.abs(lane) * hs[0] > h / 2 ? hs[0] / Math.max(h, 1) : 1) * (h / hs[0]);
      const end = x > gx[3] - 40;
      fx.pt(x, y, end ? 255 : 246, end ? 220 : 185, end ? 140 : 74, 0.34 * flow * fa, 1);
    }
    fx.flush(ctx, 1);
    gx.forEach((x, k) => {
      const a = seg(t, 1 + k * 1.3, 2.2 + k * 1.3) * fa;
      hairline(ctx, x, cy - hs[k] / 2 - 10, x, cy + hs[k] / 2 + 10, hexA(C.paper, 0.35 * a), 1.5);
      text(ctx, disp[k], x, cy - H0 / 2 - 70, { size: k === 3 ? 48 : 40, weight: 800, font: 'display', align: 'center', color: k === 3 ? C.goldSoft : C.paper, alpha: a });
      text(ctx, labs[k], x, cy - H0 / 2 - 36, { size: 18, color: C.mute, align: 'center', alpha: a });
    });
    source(ctx, `${fact('impact_funnel').source} · band height on a square-root scale`, 960, 860, fa, 'center');
  }
  const ba = seg(t, 9, 10.5) * (1 - seg(t, 17.5, 19));
  if (ba > 0) {
    ctx.save(); ctx.globalAlpha = ba * 0.85; ctx.fillStyle = '#04060D'; ctx.fillRect(0, 0, 1920, 1080); ctx.restore();
    kineticText(ctx, '8%', 300, 560, seg(t, 9.2, 10.8), { size: 260, color: C.goldSoft, align: 'left' });
    text(ctx, 'of each year’s new dormancy', 300, 640, { size: 30, weight: 600, alpha: ba });
    text(ctx, 'kept in use · mid case · team estimate · about 18 lakh accounts', 300, 678, { size: 19, color: C.mute, alpha: ba });
    const X = 1040;
    const ca = seg(t, 11, 12.5) * ba;
    text(ctx, 'Cost per account brought into use', X, 380, { size: 22, weight: 700, alpha: ca });
    const sc = (v: number) => X + (v / 500) * 700;
    ctx.save(); ctx.globalAlpha = ca;
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(X, 410, 700, 30);
    ctx.fillStyle = C.gold; ctx.fillRect(sc(166), 410, (sc(441) - sc(166)) * easeOutCubic(seg(t, 11.5, 13)), 30);
    ctx.restore();
    text(ctx, '₹166 to ₹441', sc(166), 480, { size: 30, weight: 800, font: 'display', color: C.goldSoft, alpha: ca });
    const oa = seg(t, 13, 14.5) * ba;
    hairline(ctx, sc(250), 396, sc(250), 454, hexA(C.paper, oa), 2);
    text(ctx, '≈ ₹250 to open one account', sc(250) + 10, 530, { size: 19, alpha: oa });
    source(ctx, 'team calculation · open cost: MSC 2011', X, 562, oa);
    const pa = seg(t, 14.5, 16) * ba;
    text(ctx, '96%', X, 680, { size: 64, weight: 800, font: 'display', alpha: pa });
    text(ctx, 'of Jan Dhan accounts sit in public sector banks and RRBs.', X + 150, 662, { size: 19, alpha: pa, maxWidth: 560 });
    text(ctx, 'One model container, built once by RBIH, hosted by each.', X + 150, 690, { size: 19, color: C.mute, alpha: pa, maxWidth: 560 });
  }
  // final shot
  const fs = seg(t, 18, 20.5);
  if (fs > 0) {
    const cam: Cam = { cx: 500, cy: 330, zoom: 0.9 };
    drawMap(ctx, cam, data, { alpha: fs, month: 42, rails: 0.4 });
    drawAccounts(fx, cam, data, data.lightSetu, 42, { alpha: fs * 1.05 });
    // bridge of light
    const bp = easeInOutCubic(seg(t, 20, 24));
    const pts = cache.bridgePts;
    const nb = pts.length;
    for (let k = 0; k < 1600; k++) {
      const u0 = h1(k * 11);
      if (u0 > bp) continue;
      const fidx = u0 * (nb - 1);
      const j = Math.floor(fidx), f = fidx - j;
      const p0 = pts[j], p1 = pts[Math.min(nb - 1, j + 1)];
      const jitter = (h1(k * 11 + 1) - 0.5) * 6;
      const tw = 0.6 + 0.4 * Math.sin(t * 3 + k);
      fx.pt(lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f) + jitter, 255, 214, 140, 0.5 * tw * fs, 2);
    }
    fx.flush(ctx, 1.1);
    ctx.save(); ctx.globalAlpha = fs; ctx.strokeStyle = hexA(C.goldSoft, 0.7); ctx.lineWidth = 2; drawPath(ctx, pts, bp); ctx.restore();
    const ta = seg(t, 23, 25);
    if (ta > 0) {
      ctx.save(); ctx.globalAlpha = ta * 0.55;
      const g = ctx.createLinearGradient(0, 300, 0, 760); g.addColorStop(0, 'rgba(4,6,13,0)'); g.addColorStop(0.5, 'rgba(4,6,13,0.9)'); g.addColorStop(1, 'rgba(4,6,13,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 300, 1920, 460); ctx.restore();
      text(ctx, 'सेतु', 860, 560, { size: 150, weight: 700, font: 'deva', color: C.gold, align: 'right', alpha: ta, shadow: 'rgba(246,185,74,0.6)' });
      text(ctx, '·', 920, 545, { size: 90, weight: 700, color: C.goldSoft, align: 'center', alpha: ta });
      text(ctx, 'Setu', 980, 560, { size: 150, weight: 800, font: 'display', alpha: ta });
      kineticText(ctx, 'From accounts opened to accounts used.', 960, 660, seg(t, 24.2, 26.2), { size: 44, weight: 600, align: 'center', color: C.paper });
    }
    const ua = seg(t, 19, 21) * (1 - seg(t, 23, 24));
    text(ctx, `Month 42 · with Setu · ${pct(data.inUseSetu[41], 0)} of accounts in use vs ${pct(data.inUseCf[41], 0)} without · simulated`, 960, 980 - 70, { size: 18, color: C.mute, align: 'center', alpha: ua, font: 'mono' });
  }
  void countUp; void roundRect; void glow; void easeOutBack;
};
