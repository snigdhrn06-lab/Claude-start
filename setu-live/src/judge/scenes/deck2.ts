// Chapters 04 to 07, following deck slides 5 and 6.
import { clamp, easeInOutCubic, easeOutBack, easeOutCubic, easeOutExpo, h1, lerp, seg } from '../easing';
import { Cam, camXform, chip, fmt, glow, hairline, icon, panel, roundRect, shockwave, text } from '../kit';
import { drawMap, lightAt } from '../map';
import { C, CAUSE_COLORS, CAUSE_RGB, hexA } from '../palette';
import { CAUSE_ICONS } from '../../ui/iconPaths';
import { CAUSE_FIX, CAUSE_LABEL, CAUSES } from '../../sim/assumptions';
import { fact, factNum } from '../../data/facts';
import type { SceneFn } from './types';
import { BX0, BX1, arrow, bounce, card, ease, header, impact, inside, para, scramble, simTag, snap, src, stageBg, sweep } from './stage';

type Data = Parameters<SceneFn>[0]['data'];
const SYN = 'Computed on synthetic data. Shows how the five tests work, not a result.';

// ---------------------------------------------------------------- 04 How Setu works
export const setuCh: SceneFn = ({ ctx, fx, t, amb, data }) => {
  stageBg(ctx, amb, C.teal, 0.5);
  header(ctx, t, 'THE SOLUTION · DECK SLIDE 5', 'Setu runs inside each bank, once a month');
  // the bank
  const BK = { x: BX0, y: 232, w: 960, h: 370 };
  const bp = card(ctx, BK.x, BK.y, BK.w, BK.h, seg(t, 0.8, 1.6), { accent: C.teal, tint: 'rgba(8,24,30,0.72)' });
  if (bp > 0) {
    const a = inside(bp);
    icon(ctx, 'bank', BK.x + 40, BK.y + 40, 30, C.teal, a);
    text(ctx, 'INSIDE EACH BANK', BK.x + 66, BK.y + 48, { size: 20, font: 'mono', color: C.teal, alpha: a, tracking: 3 });
    text(ctx, 'names, numbers and balances never leave', BK.x + BK.w - 26, BK.y + 48, { size: 18, color: C.mute, align: 'right', alpha: a });
  }
  // RBIH container with the three steps
  const CT = { x: BK.x + 30, y: BK.y + 150, w: BK.w - 60, h: 170 };
  const ca = ease(t, 1.6, 0.4);
  if (ca > 0) {
    ctx.save();
    ctx.globalAlpha = ca;
    ctx.strokeStyle = hexA(C.teal, 0.7);
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -amb * 16;
    ctx.lineWidth = 2;
    roundRect(ctx, CT.x, CT.y, CT.w, CT.h, 14);
    ctx.stroke();
    ctx.restore();
    text(ctx, 'RBIH CONTAINER', CT.x + 18, CT.y - 12, { size: 18, font: 'mono', color: C.teal, alpha: ca, tracking: 2 });
  }
  const steps: [string, string][] = [['Monthly extract', 'the file banks already build'], ['Feature builder', 'six signals per account'], ['Risk + cause model', 'score and likely cause']];
  const sw = (CT.w - 40 - 2 * 50) / 3;
  const sx = (k: number) => CT.x + 20 + k * (sw + 50);
  steps.forEach(([s, d], k) => {
    const a = bounce(t, 2.0 + k * 0.4);
    if (a <= 0) return;
    const x = sx(k), y = CT.y + 30;
    ctx.save();
    ctx.translate(x + sw / 2, y + 55);
    ctx.scale(clamp(a, 0, 1.15), clamp(a, 0, 1.15));
    panel(ctx, -sw / 2, -55, sw, 110, { r: 12, tint: 'rgba(14,30,40,0.92)' });
    text(ctx, s, -sw / 2 + 20, -10, { size: 24, weight: 700 });
    text(ctx, d, -sw / 2 + 20, 22, { size: 18, color: C.mute, maxWidth: sw - 30 });
    ctx.restore();
    if (k < 2) arrow(ctx, x + sw + 6, y + 55, x + sw + 44, y + 55, ease(t, 2.3 + k * 0.4, 0.3), C.teal, { w: 3 });
  });
  // optional look-ups from above
  const lk = ease(t, 3.4, 0.4);
  if (lk > 0) {
    const lx = sx(1) + sw / 2;
    chip(ctx, lx - 210, BK.y + 104, 'Tier 2 · NPCI mapper', { color: C.blue, size: 18, alpha: lk });
    chip(ctx, lx + 20, BK.y + 104, 'Tier 3 · PFMS', { color: C.blue, size: 18, alpha: lk });
    arrow(ctx, lx, BK.y + 122, lx, CT.y + 28, lk, hexA(C.blue, 0.8), { dash: [5, 5], flow: amb * 20 });
    text(ctx, 'optional look-ups', lx + 200, BK.y + 112, { size: 16, color: C.mute, alpha: lk });
  }
  // data particles flowing through the container
  if (t > 2.6) {
    const fa = ease(t, 2.6, 0.6);
    for (let k = 0; k < 90; k++) {
      const u = ((amb + t) * 0.18 + h1(k)) % 1;
      const x = lerp(CT.x + 16, CT.x + CT.w - 16, u), y = CT.y + CT.h - 14 + Math.sin(u * 30 + k) * 4;
      fx.pt(x, y, 53, 208, 186, 0.7 * fa, 2);
    }
    fx.flush(ctx, 1.1);
  }
  // the coded flag leaves the bank → hub
  const fl = snap(t, 4.6, 0.6);
  const outY = 650;
  if (fl > 0) {
    const fx0 = sx(2) + sw / 2;
    arrow(ctx, fx0, CT.y + CT.h, fx0, outY - 22, ease(t, 4.6, 0.3), C.gold, { w: 3 });
    const px = lerp(fx0, BK.x + 360, easeInOutCubic(seg(t, 5.0, 6.0)));
    chip(ctx, px, outY, `coded flag ${data.sunita.coded}`, { color: C.gold, size: 20, align: 'center', mono: true, alpha: fl });
  }
  // the monthly loop
  const lp = ease(t, 6.0, 0.5);
  if (lp > 0) {
    const loop = ['Score', 'Flag', 'Route', 'Act on rail', 'Measure', 'Retrain'];
    let x = BX0;
    loop.forEach((l, k) => {
      const a = lp * ease(t, 6.0 + k * 0.15, 0.3);
      const w = chip(ctx, x, 712, l, { color: k === 3 ? C.gold : C.teal, size: 20, alpha: a });
      if (k < loop.length - 1) text(ctx, '→', x + w + 6, 719, { size: 20, color: C.mute, alpha: a });
      x += w + 34;
    });
    text(ctx, '↻ monthly', x + 4, 719, { size: 20, weight: 700, color: C.teal, alpha: lp });
  }
  // 3 of 6 months
  const ua = ease(t, 14.6, 0.4);
  {
    const y = 760, h = 180;
    const p = card(ctx, BX0, y, BK.w, h, seg(t, 14.6, 15.3), { accent: C.gold, glowCol: ua > 0 ? 'rgba(246,185,74,0.18)' : undefined });
    if (p > 0) {
      const a = inside(p);
      text(ctx, 'What counts as use', BX0 + 26, y + 46, { size: 24, weight: 700, alpha: a });
      text(ctx, 'her own transactions in 3 of 6 months', BX0 + 26, y + 80, { size: 22, color: C.goldSoft, alpha: a });
      const on = [1, 0, 1, 1, 0, 1];
      on.forEach((v, k) => {
        const bx = BX0 + 26 + k * 70, by = y + 104;
        const q = ease(t, 15 + k * 0.12, 0.25) * a;
        ctx.save(); ctx.globalAlpha = q;
        roundRect(ctx, bx, by, 56, 52, 10);
        ctx.fillStyle = v ? hexA(C.gold, 0.85) : 'rgba(255,255,255,0.05)'; ctx.fill();
        ctx.strokeStyle = v ? C.gold : 'rgba(255,255,255,0.2)'; ctx.stroke(); ctx.restore();
        icon(ctx, v ? 'check' : 'cross', bx + 28, by + 26, 24, v ? '#1A1206' : C.mute, q, 3);
      });
      const ra = ease(t, 15.9, 0.3) * a;
      text(ctx, '4 of 6', BX0 + 470, y + 146, { size: 44, weight: 800, color: C.gold, alpha: ra });
      text(ctx, '→ counted as in use', BX0 + 610, y + 128, { size: 24, weight: 600, alpha: ra });
      text(ctx, 'credits alone do not count', BX0 + 610, y + 156, { size: 18, color: C.mute, alpha: ra });
    }
  }
  // right column: six signals
  const RX = 1110, RW = BX1 - RX;
  const sigA = ease(t, 6.6, 0.4);
  if (sigA > 0) {
    text(ctx, 'Six signals the bank already holds', RX, 260, { size: 24, weight: 700, alpha: sigA });
    impact(ctx, RX + 200, 252, seg(t, 6.6, 7.6), C.teal, 0.7);
  }
  const sigs: [string, any][] = [['Credits and DBT arriving', 'coin'], ['Her own transactions', 'check'], ['Assisted transactions', 'agent'], ['Failed authentications', 'fingerprint'], ['OTP blocks', 'phoneSlash'], ['Balance building up', 'wall']];
  sigs.forEach(([s, ic], k) => {
    const a = ease(t, 6.9 + k * 0.16, 0.3);
    if (a <= 0) return;
    const x = RX + (k % 2) * (RW / 2), y = 292 + Math.floor(k / 2) * 62;
    panel(ctx, x, y, RW / 2 - 12, 52, { r: 12, alpha: a });
    icon(ctx, ic, x + 28, y + 26, 24, C.teal, a);
    text(ctx, s, x + 52, y + 33, { size: 20, alpha: a, maxWidth: RW / 2 - 70 });
  });
  // five tests
  const T = data.tiers[0];
  const tests: [string, string, string, boolean][] = [
    ['Separates quiet from active', 'AUC ≥ 0.80', T.auc.toFixed(2), T.auc >= 0.8],
    ['Catches most at-risk accounts', 'F2 ≥ 0.60', T.f2.toFixed(2), T.f2 >= 0.6],
    ['Scores mean what they say', 'calibration error ≤ 0.03', T.ece.toFixed(3), T.ece <= 0.03],
    ['Fair to women', 'recall women / men 0.9 to 1.1', T.recallRatio.toFixed(2), T.recallRatio >= 0.9 && T.recallRatio <= 1.1],
    ['Gets the cause right', 'cause accuracy ≥ 70%', `${(data.tiers[data.tiers.length - 1].causeAcc * 100).toFixed(0)}%`, data.tiers[data.tiers.length - 1].causeAcc >= 0.7],
  ];
  const TY = 500;
  const tp = card(ctx, RX, TY, RW, 440, seg(t, 10.2, 10.9), { accent: C.teal });
  if (tp > 0) {
    const a = inside(tp);
    text(ctx, 'Five tests before anyone acts', RX + 26, TY + 46, { size: 24, weight: 700, alpha: a });
    simTag(ctx, RX + RW - 24, TY + 40, a, 'SYNTHETIC DATA', 'right');
    tests.forEach(([n, th, v, ok], k) => {
      const q = ease(t, 10.6 + k * 0.42, 0.3) * a;
      const y = TY + 92 + k * 56;
      text(ctx, n, RX + 26, y, { size: 21, weight: 600, alpha: q });
      text(ctx, th, RX + 26, y + 24, { size: 17, color: C.mute, alpha: q, font: 'mono' });
      text(ctx, scramble(v, seg(t, 10.7 + k * 0.42, 11.3 + k * 0.42), k), RX + RW - 190, y + 8, { size: 26, weight: 800, align: 'right', alpha: q, font: 'mono' });
      chip(ctx, RX + RW - 24, y + 2, ok ? 'pass' : 'fail', { color: ok ? C.green : C.ember, icon: ok ? 'check' : 'cross', size: 18, align: 'right', alpha: q * ease(t, 11.0 + k * 0.42, 0.25) });
      if (k < 4) hairline(ctx, RX + 26, y + 36, RX + RW - 26, y + 36, `rgba(255,255,255,${0.06 * q})`);
    });
    para(ctx, SYN, RX + 26, TY + 386, RW - 52, { size: 17, color: C.mute, alpha: a * ease(t, 12.6) });
  }
  // hub badge between the bank and the right column
  if (fl > 0) {
    const hx = BK.x + 700, hy = outY;
    const a = ease(t, 6.0, 0.3);
    glow(ctx, hx, hy, 70, C.gold, a * (0.6 + 0.2 * Math.sin(amb * 3)));
    arrow(ctx, BK.x + 560, hy, hx - 60, hy, a, C.gold, { w: 3 });
    chip(ctx, hx, hy, 'Setu hub · coded flags only', { color: C.gold, size: 20, alpha: a, icon: 'shield' });
  }
  if (t > 17) sweep(ctx, BK.x, BK.y, BK.w, BK.h, amb * 0.1, C.teal, 0.04);
};

// ---------------------------------------------------------------- 05 Cause → fix → rail
const OWNER_COL = ['', C.teal, '#B388FF', C.blue];
const OWNER_LABEL = ['', 'Agent', 'SHG sakhi', 'Branch'];
const FCAM: Cam = { cx: 520, cy: 322, zoom: 0.31 };
const FC = { x: 1320, y: 560 };
const SHORT_FIX = ['Iris, or card + PIN', 'Card + PIN, her own number', 'Re-seed at the branch', 'Overdraft, with consent', 'SHG sakhi or new agent', 'Leave it alone'];
const RAIL = ['AePS · UIDAI', 'micro-ATM', 'NPCI mapper', 'PMJDY overdraft', 'SHG network', 'No action'];

function ownerPos(data: Data, owner: number, id: number): [number, number] {
  const d = data.district;
  if (owner === 1) return [d.agents[id].x, d.agents[id].y];
  if (owner === 2) return [d.shgs[id].x, d.shgs[id].y];
  return [d.branches[id].x, d.branches[id].y];
}

export const fixCh: SceneFn = ({ ctx, fx, t, amb, data }) => {
  stageBg(ctx, amb, C.blue, 0.4);
  header(ctx, t, 'CAUSE → FIX → RAIL · DECK SLIDE 6', 'Same silence, six causes, six different fixes');
  const by = data.live[0]?.explain.byCause ?? [0, 0, 0, 0, 0, 0];
  const TW = 980, RH = 108;
  CAUSES.forEach((c, k) => {
    const y = 232 + k * (RH + 8);
    const p = card(ctx, BX0, y, TW, RH, seg(t, 0.8 + k * 0.32, 1.5 + k * 0.32), { accent: CAUSE_COLORS[k] });
    if (p <= 0) return;
    const a = inside(p);
    const f = CAUSE_FIX[c];
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = hexA(CAUSE_COLORS[k], 0.14); ctx.beginPath(); ctx.arc(BX0 + 50, y + RH / 2, 28, 0, 6.283); ctx.fill(); ctx.restore();
    icon(ctx, CAUSE_ICONS[k], BX0 + 50, y + RH / 2, 30, CAUSE_COLORS[k], a);
    text(ctx, CAUSE_LABEL[c], BX0 + 94, y + 44, { size: 24, weight: 700, alpha: a });
    text(ctx, `${fmt(by[k])} estimated`, BX0 + 94, y + 76, { size: 17, color: C.mute, font: 'mono', alpha: a });
    const fa = ease(t, 1.3 + k * 0.32, 0.3) * a;
    arrow(ctx, BX0 + 360, y + RH / 2, BX0 + 396, y + RH / 2, fa, CAUSE_COLORS[k], { w: 2.5 });
    para(ctx, SHORT_FIX[k], BX0 + 410, y + 62, 300, { size: 21, alpha: fa, lh: 24, weight: 600 });
    // rail badge: every fix shows its rail
    const rail = RAIL[k];
    chip(ctx, BX0 + TW - 20, y + RH / 2, rail, { color: c === 'doesnt-need' ? C.mute : C.gold, size: 17, align: 'right', alpha: fa, icon: c === 'doesnt-need' ? 'dashedCircle' : 'shield' });
  });
  text(ctx, 'Quiet accounts by estimated cause, simulated district, first live month', BX0, 952, { size: 17, color: C.mute, font: 'mono', alpha: ease(t, 3) });
  // right: the district, flags raining and routing
  const ma = ease(t, 6.8, 0.5);
  const { s, tx, ty } = camXform(FCAM, FC.x, FC.y);
  if (ma > 0) {
    drawMap(ctx, FCAM, data, { alpha: ma, month: 25, rails: 0.9, cx: FC.x, cy: FC.y, roads: 0.5 });
    text(ctx, 'Routing, month 25', 1110, 268, { size: 22, weight: 700, alpha: ma });
    simTag(ctx, 1110, 300, ma);
    const lines = data.routeLines;
    for (let k = 0; k < lines.length; k++) {
      const L = lines[k];
      const d0 = 7.0 + h1(k * 3) * 1.4;
      const drop = easeOutExpo(seg(t, d0, d0 + 0.5));
      if (drop <= 0) continue;
      const ax = tx + data.ax[L.i] * s, ay = ty + data.ay[L.i] * s;
      const col = CAUSE_RGB[L.cause];
      const yy = lerp(ay - 220, ay, drop);
      fx.pt(ax, yy, col[0], col[1], col[2], 0.55, 2);
      if (drop < 1) fx.pt(ax, yy - 12, col[0], col[1], col[2], 0.35);
      const rp = easeInOutCubic(seg(t, d0 + 0.8, d0 + 2.0));
      if (rp > 0 && L.owner) {
        const [ox, oy] = ownerPos(data, L.owner, L.ownerId);
        const X = tx + ox * s, Y = ty + oy * s;
        ctx.save();
        ctx.globalAlpha = 0.1 * ma;
        ctx.strokeStyle = OWNER_COL[L.owner];
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, X, rp), lerp(ay, Y, rp)); ctx.stroke();
        ctx.restore();
        // a packet travelling the line on the hold
        if (rp >= 1 && k % 6 === 0) {
          const u = (amb * 0.5 + h1(k)) % 1;
          fx.pt(lerp(ax, X, u), lerp(ay, Y, u), 255, 230, 170, 0.5);
        }
      }
    }
    fx.flush(ctx, 1.0);
    // owner legend
    [1, 2, 3].forEach((o, k) => {
      const a = ma * ease(t, 9 + k * 0.15, 0.3);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = OWNER_COL[o]; ctx.fillRect(1110 + k * 130, 852, 22, 4); ctx.restore();
      text(ctx, OWNER_LABEL[o], 1140 + k * 130, 860, { size: 19, alpha: a });
    });
  }
  // the agent's phone: a work list inside the existing BC app
  const PX = 1540, PY = 230, PW = 284, PH = 640;
  const pp = snap(t, 10.8, 0.5);
  if (pp > 0) {
    const yOff = (1 - pp) * 60;
    ctx.save();
    ctx.globalAlpha = pp;
    ctx.translate(0, yOff);
    ctx.shadowColor = 'rgba(53,208,186,0.25)';
    ctx.shadowBlur = 40;
    roundRect(ctx, PX, PY, PW, PH, 34);
    ctx.fillStyle = '#0A0F1E';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();
    roundRect(ctx, PX + PW / 2 - 40, PY + 12, 80, 8, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    text(ctx, 'BC APP · EXISTING', PX + 20, PY + 52, { size: 16, font: 'mono', color: C.teal, tracking: 1 });
    text(ctx, `${data.sunita.agentName} · today`, PX + 20, PY + 82, { size: 20, weight: 700 });
    const wl = data.sunita.worklist.slice(0, 5);
    wl.forEach((w, k) => {
      const q = ease(t, 11.2 + k * 0.22, 0.3);
      const y = PY + 104 + k * 100;
      ctx.globalAlpha = pp * q;
      roundRect(ctx, PX + 14, y, PW - 28, 90, 12);
      ctx.fillStyle = w.isSunita ? hexA(C.gold, 0.12) : 'rgba(255,255,255,0.04)';
      ctx.fill();
      if (w.isSunita) { ctx.strokeStyle = hexA(C.gold, 0.7); ctx.stroke(); }
      ctx.globalAlpha = 1;
      text(ctx, `${k + 1}. ${w.id}`, PX + 28, y + 28, { size: 17, font: 'mono', color: w.isSunita ? C.gold : C.paper, alpha: pp * q });
      text(ctx, CAUSE_LABEL[CAUSES[w.cause]], PX + 28, y + 54, { size: 18, weight: 600, color: CAUSE_COLORS[w.cause], alpha: pp * q, maxWidth: PW - 60 });
      text(ctx, w.rail.split(' · ')[0], PX + 28, y + 78, { size: 16, color: C.mute, alpha: pp * q, maxWidth: PW - 60 });
    });
    ctx.restore();
    const la = ease(t, 12.6, 0.4);
    para(ctx, 'A work list inside the agent\'s existing BC device or app. Not a new app.', PX - 10, PY + PH + 40, PW + 20, { size: 19, color: C.teal, weight: 600, alpha: la, lh: 25 });
  }
  if (t > 14.4) sweep(ctx, BX0, 232, TW, 6 * (RH + 8), amb * 0.1, C.gold, 0.03);
};

// ---------------------------------------------------------------- 06 Sunita with Setu
export const sunitaCh: SceneFn = ({ ctx, fx, t, amb, data }) => {
  stageBg(ctx, amb, C.gold, 0.35);
  const S = data.sunita;
  const rec = S.setu;
  const vm = S.visitMonth;
  header(ctx, t, 'ONE ACCOUNT, FIVE STEPS · DECK SLIDE 6', 'Sunita, with Setu');
  let own = 0;
  for (let m = vm; m < Math.min(42, vm + 6); m++) if (rec.self[m - 1] > 0) own++;
  const top = S.reasons.slice(0, 1).map((r) => r.label.toLowerCase());
  const steps: [string, string, string, string][] = [
    ['Flag', 'Month 25', `risk ${S.risk.toFixed(2)}, likely to stay quiet`, C.ember],
    ['Diagnose', CAUSE_LABEL[CAUSES[S.predicted]], top.join(', '), CAUSE_COLORS[S.predicted]],
    ['Act', 'Iris at the agent', `${S.agentName} · AePS rail`, C.teal],
    ['Confirm', 'Withdrawal she approved', `month ${vm}, her own transaction`, C.green],
    ['Outcome', `${own} of 6 months`, `in use · agent earns ₹100`, C.gold],
  ];
  const SW = (BX1 - BX0 - 4 * 24) / 5;
  steps.forEach(([n, a1, a2, col], k) => {
    const x = BX0 + k * (SW + 24), y = 220;
    const t0 = [0.8, 2.6, 5.2, 7.8, 11.6][k];
    const p = card(ctx, x, y, SW, 150, seg(t, t0, t0 + 0.6), { accent: col });
    if (k > 0) arrow(ctx, x - 22, y + 75, x - 4, y + 75, ease(t, t0, 0.3), hexA(C.paper, 0.6), { w: 2 });
    if (p <= 0) return;
    const a = inside(p);
    text(ctx, `${k + 1} · ${n.toUpperCase()}`, x + 24, y + 38, { size: 18, font: 'mono', color: col, alpha: a, tracking: 2 });
    text(ctx, a1, x + 24, y + 80, { size: 26, weight: 800, alpha: a, maxWidth: SW - 40 });
    para(ctx, a2, x + 24, y + 112, SW - 40, { size: 18, color: C.mute, alpha: a, lh: 22 });
    if (t > t0 && t < t0 + 1) impact(ctx, x + SW / 2, y + 150, seg(t, t0, t0 + 1), col, 0.5);
  });
  // ribbon: her account month by month, Setu goes live at 25
  const RX0 = BX0 + 160, RX1 = 1140, m0 = 1, m1 = Math.min(42, vm + 9);
  const xOf = (m: number) => RX0 + ((m - m0) / (m1 - m0)) * (RX1 - RX0);
  const ra = ease(t, 1.0, 0.5);
  const mu = m0 + (m1 - m0) * easeInOutCubic(seg(t, 1.2, 10.2));
  const rY = { cr: 514, b0: 630, b1: 540, self: 680, auth: 726 };
  if (ra > 0) {
    panel(ctx, BX0, 410, RX1 - BX0 + 40, 360, { alpha: ra });
    text(ctx, 'Sunita’s account, month by month', BX0 + 24, 446, { size: 22, weight: 700, alpha: ra });
    simTag(ctx, RX1 + 16, 440, ra, 'SIMULATED', 'right');
    const lab = (s: string, y: number) => text(ctx, s, RX0 - 16, y, { size: 17, color: C.mute, align: 'right', alpha: ra });
    lab('Credits', rY.cr + 4); lab('Balance', (rY.b0 + rY.b1) / 2 + 6); lab('Her own', rY.self + 6); lab('Auth tries', rY.auth + 6);
    const maxB = Math.max(...rec.balance.slice(0, m1), 1);
    const pts: [number, number][] = [];
    for (let m = m0; m <= Math.min(m1, Math.floor(mu)); m++) pts.push([xOf(m), lerp(rY.b0, rY.b1, rec.balance[m - 1] / maxB)]);
    if (pts.length > 1) {
      ctx.save(); ctx.globalAlpha = ra;
      const g = ctx.createLinearGradient(0, rY.b1, 0, rY.b0); g.addColorStop(0, 'rgba(246,185,74,0.25)'); g.addColorStop(1, 'rgba(246,185,74,0)');
      ctx.beginPath(); ctx.moveTo(pts[0][0], rY.b0); pts.forEach((p) => ctx.lineTo(p[0], p[1])); ctx.lineTo(pts[pts.length - 1][0], rY.b0); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5; ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.restore();
    }
    for (let m = m0; m <= m1; m++) {
      const f = clamp(mu - m + 1);
      if (f <= 0) break;
      const x = xOf(m);
      ctx.save(); ctx.globalAlpha = ra * f;
      if (rec.credits[m - 1] > 0) { ctx.fillStyle = C.goldSoft; ctx.fillRect(x - 2.5, rY.cr - 22, 5, 22); }
      const sN = Math.min(3, rec.self[m - 1]);
      for (let k = 0; k < sN; k++) { ctx.fillStyle = m >= vm ? C.gold : C.paper; ctx.beginPath(); ctx.arc(x, rY.self + 8 - k * 10, 4, 0, 6.283); ctx.fill(); }
      const fails = rec.failures[m - 1], ok = Math.max(0, rec.attempts[m - 1] - fails);
      for (let k = 0; k < Math.min(3, ok + fails); k++) {
        const y = rY.auth + 8 - k * 11;
        if (k < ok) { ctx.strokeStyle = C.green; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.283); ctx.stroke(); }
        else { ctx.strokeStyle = C.ember; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); ctx.stroke(); }
      }
      ctx.restore();
      if (m % 6 === 1 || m === m1) text(ctx, String(m), x, 756, { size: 16, font: 'mono', color: C.mute, align: 'center', alpha: ra * f });
    }
    // markers
    const lx = xOf(25) - (xOf(2) - xOf(1)) / 2;
    if (mu > 24) {
      hairline(ctx, lx, 460, lx, 740, hexA(C.teal, 0.7 * ra), 1.5, [5, 5]);
      text(ctx, 'Setu goes live', lx + 8, 478, { size: 17, color: C.teal, alpha: ra });
    }
    if (mu > S.onset) text(ctx, 'goes quiet', xOf(S.onset) + 6, 478, { size: 17, color: C.ember, alpha: ra });
    if (mu > vm) {
      hairline(ctx, xOf(vm), 490, xOf(vm), 740, hexA(C.gold, 0.8 * ra), 2);
      glow(ctx, xOf(vm), rY.self, 40, C.gold, ra * (0.6 + 0.3 * Math.sin(amb * 4)));
    }
  }
  // iris moment, then the receipt that stays
  const IX = 1500, IY = 590;
  const ia = ease(t, 5.0, 0.4);
  const ok = seg(t, 7.6, 7.9);
  if (ia > 0) {
    panel(ctx, 1220, 410, BX1 - 1220, 360, { alpha: ia, glow: ok > 0 ? 'rgba(99,230,165,0.15)' : undefined });
    const ringCol = ok > 0 ? C.green : C.teal;
    const shrink = easeInOutCubic(seg(t, 8.2, 9.2));
    const cx = lerp(IX, 1300, shrink), cy = lerp(IY, 470, shrink), sc = lerp(1, 0.35, shrink);
    for (let k = 0; k < 4; k++) {
      const r = (52 + k * 26) * sc;
      const rot = (amb + t) * (k % 2 ? -0.9 : 0.7) * (1 + k * 0.3);
      ctx.save();
      ctx.globalAlpha = ia * (0.9 - k * 0.15);
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = k === 0 ? 3 : 2;
      ctx.setLineDash(k === 1 ? [4, 10] : k === 2 ? [30, 14, 4, 14] : k === 3 ? [70, 26] : []);
      ctx.beginPath(); ctx.arc(cx, cy, r, rot, rot + Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    icon(ctx, 'iris', cx, cy, 80 * sc, C.paper, ia, 1.6);
    if (ok <= 0) {
      const sy = IY - 110 + (((amb + t) * 1.2) % 1) * 220;
      ctx.save(); ctx.globalAlpha = ia * 0.8; ctx.fillStyle = C.teal; ctx.fillRect(IX - 130, sy, 260, 2); ctx.restore();
      text(ctx, 'IRIS AUTHENTICATION · AePS', IX, IY + 150, { size: 18, font: 'mono', color: C.mute, align: 'center', alpha: ia, tracking: 2 });
    }
    if (t > 7.8) { shockwave(ctx, IX, IY, seg(t, 7.8, 8.8), C.green, 260); impact(ctx, IX, IY, seg(t, 7.8, 8.8), C.gold, 1.2); }
    const rc = ease(t, 8.6, 0.5);
    if (rc > 0) {
      const amt = rec.credits[vm - 1] || rec.credits.find((v) => v > 0) || 0;
      text(ctx, 'PENSION WITHDRAWN', 1360, 476, { size: 18, font: 'mono', color: C.goldSoft, tracking: 2, alpha: rc });
      text(ctx, `₹${fmt(Math.round(amt))}`, 1250, 580, { size: 76, weight: 800, font: 'display', alpha: rc, shadow: 'rgba(246,185,74,0.4)' });
      chip(ctx, 1250, 640, 'Approved by Sunita herself', { color: C.gold, icon: 'check', size: 20, alpha: rc });
      chip(ctx, 1250, 700, 'iris at the agent · AePS rail', { color: C.teal, icon: 'iris', size: 18, alpha: rc });
      text(ctx, 'simulated amount', BX1 - 24, 746, { size: 16, color: C.mute, align: 'right', alpha: rc });
    }
  }
  // bottom: her light turns gold, and matched vs wrong fix
  const ba = ease(t, 10.6, 0.4);
  if (ba > 0) {
    panel(ctx, BX0, 800, 700, 140, { alpha: ba });
    const lx = BX0 + 80, ly = 870;
    const f = seg(t, 10.8, 11.6);
    const c = lightAt(data.lightSetu, S.i, lerp(24, Math.min(42, vm + 6), f));
    const col = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
    glow(ctx, lx, ly, 80, f > 0.5 ? C.gold : C.ember, ba * (0.8 + 0.2 * Math.sin(amb * 3)));
    ctx.save(); ctx.globalAlpha = ba; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(lx, ly, 14, 0, 6.283); ctx.fill(); ctx.restore();
    if (t > 11) shockwave(ctx, lx, ly, seg(t, 11, 12), C.gold, 120);
    text(ctx, 'Her light on the map', lx + 60, ly - 10, { size: 22, weight: 700, alpha: ba });
    text(ctx, 'quiet → in use, her own transactions in 3 of 6 months', lx + 60, ly + 22, { size: 19, color: C.mute, alpha: ba });
  }
  const ma = ease(t, 11.8, 0.4);
  if (ma > 0) {
    const X = BX0 + 730, W = BX1 - X;
    panel(ctx, X, 800, W, 140, { alpha: ma });
    text(ctx, 'Why the cause matters', X + 26, 838, { size: 22, weight: 700, alpha: ma });
    simTag(ctx, X + W - 24, 832, ma, 'SIMULATED', 'right');
    const ms = data.matchSuccess;
    const bar = (y: number, v: number, col: string, l: string) => {
      const p = easeOutExpo(seg(t, 12.0, 13.2));
      const bw = (W - 440) * v * p;
      text(ctx, l, X + 26, y + 18, { size: 19, alpha: ma });
      ctx.save(); ctx.globalAlpha = ma; ctx.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(ctx, X + 230, y, W - 440, 24, 5); ctx.fill(); ctx.fillStyle = col; roundRect(ctx, X + 230, y, Math.max(4, bw), 24, 5); ctx.fill(); ctx.restore();
      text(ctx, `${(v * 100 * p).toFixed(0)}% of visits work`, X + 240 + Math.max(4, bw), y + 19, { size: 19, weight: 700, color: col, alpha: ma });
    };
    bar(858, ms.matched, C.green, 'Fix matches cause');
    bar(896, ms.mismatched, C.ember, 'Wrong fix');
  }
};

// ---------------------------------------------------------------- 07 Scorecard and pay
export const payCh: SceneFn = ({ ctx, t, amb, data }) => {
  stageBg(ctx, amb, C.blue, 0.4);
  header(ctx, t, 'SCORECARD AND INCENTIVES · DECK SLIDE 6', 'Count use. Pay for use.');
  const LW = 900;
  // NAAG: opened vs in use
  const np = card(ctx, BX0, 228, LW, 300, seg(t, 0.8, 1.4), { accent: C.ember });
  if (np > 0) {
    const a = inside(np);
    text(ctx, 'What the system counts today', BX0 + 26, 272, { size: 24, weight: 700, alpha: a });
    text(ctx, 'last year, Jan Dhan', BX0 + 26, 302, { size: 18, color: C.mute, alpha: a });
    const o = factNum('opened_vs_used', 0), u = factNum('opened_vs_used', 1);
    const p = easeOutExpo(seg(t, 1.2, 2.6));
    const W = LW - 380;
    const bar = (y: number, v: number, col: string, l: string) => {
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; roundRect(ctx, BX0 + 200, y, Math.max(6, W * (v / o) * p), 46, 8); ctx.fill(); ctx.restore();
      text(ctx, l, BX0 + 26, y + 31, { size: 22, weight: 600, alpha: a });
      text(ctx, `+${(v * p).toFixed(2)} cr`, BX0 + 214 + W * (v / o) * p, y + 33, { size: 28, weight: 800, color: col, alpha: a });
    };
    bar(334, o, C.paper, 'Opened');
    bar(398, u, C.ember, 'More in use');
    if (t > 2.8) impact(ctx, BX0 + 200 + W * (u / o), 421, seg(t, 2.8, 3.8), C.ember, 0.7);
    src(ctx, 'opened_vs_used', BX0 + 26, 500, a);
  }
  // SLBC scorecard (simulated)
  const sp = card(ctx, BX0, 548, LW, 392, seg(t, 4.4, 5.0), { accent: C.teal });
  if (sp > 0) {
    const a = inside(sp);
    text(ctx, 'SLBC scorecard: net active account growth', BX0 + 26, 592, { size: 24, weight: 700, alpha: a });
    simTag(ctx, BX0 + LW - 24, 586, a, 'SIMULATED', 'right');
    const cols = ['Bank', 'Block', 'Gender', 'No Setu', 'With Setu'];
    const cx = [26, 160, 330, 520, 700];
    cols.forEach((c, k) => text(ctx, c, BX0 + cx[k], 636, { size: 17, font: 'mono', color: C.mute, alpha: a }));
    const rows = data.scorecard.slice(0, 6);
    rows.forEach((r, k) => {
      const q = a * ease(t, 5.0 + k * 0.14, 0.3);
      const y = 676 + k * 42;
      const cf = data.scorecardCf.find((x) => x.bank === r.bank && x.block === r.block && x.gender === r.gender);
      text(ctx, r.bank, BX0 + cx[0], y, { size: 20, alpha: q });
      text(ctx, `Block ${r.block + 1}`, BX0 + cx[1], y, { size: 20, alpha: q });
      text(ctx, r.gender, BX0 + cx[2], y, { size: 20, alpha: q, color: r.gender === 'Women' ? C.goldSoft : C.paper });
      const fm = (v: number) => `${v >= 0 ? '+' : ''}${fmt(Math.round(v))}`;
      text(ctx, cf ? fm(cf.naag) : '–', BX0 + cx[3], y, { size: 20, font: 'mono', color: C.mute, alpha: q });
      text(ctx, fm(r.naag), BX0 + cx[4], y, { size: 20, weight: 700, font: 'mono', color: r.naag > (cf?.naag ?? 0) ? C.green : C.ember, alpha: q });
    });
  }
  // agent pay: ₹15 a transaction → ₹100 per account in use
  const RX = BX0 + LW + 28, RW = BX1 - RX;
  const ap = card(ctx, RX, 228, RW, 380, seg(t, 6.8, 7.4), { accent: C.gold });
  if (ap > 0) {
    const a = inside(ap);
    text(ctx, 'How agents are paid', RX + 26, 272, { size: 24, weight: 700, alpha: a });
    text(ctx, 'Today', RX + 26, 330, { size: 18, font: 'mono', color: C.mute, alpha: a, tracking: 2 });
    text(ctx, `≤ ₹${fact('bc_pay_today').value}`, RX + 26, 392, { size: 54, weight: 800, color: C.mute, alpha: a });
    text(ctx, 'per transaction', RX + 26, 426, { size: 19, color: C.mute, alpha: a });
    src(ctx, 'bc_pay_today', RX + 26, 456, a, 'left', 16);
    const sw = ease(t, 7.6, 0.4);
    arrow(ctx, RX + 340, 372, RX + 400, 372, sw, C.gold, { w: 4 });
    text(ctx, 'With Setu', RX + 420, 330, { size: 18, font: 'mono', color: C.gold, alpha: sw * a, tracking: 2 });
    const v = Math.round(100 * easeOutExpo(seg(t, 7.8, 8.8)));
    text(ctx, `₹${v}`, RX + 420, 400, { size: 80, weight: 800, color: C.gold, alpha: sw * a, shadow: 'rgba(246,185,74,0.45)' });
    text(ctx, 'per account brought into use', RX + 420, 434, { size: 19, alpha: sw * a });
    text(ctx, 'paid after 3 of 6 months', RX + 420, 462, { size: 19, color: C.goldSoft, alpha: sw * a });
    if (t > 8.8) impact(ctx, RX + 500, 380, seg(t, 8.8, 9.8), C.gold, 0.8);
    para(ctx, 'The same agent earns more for one account kept in use than for many one-off transactions.', RX + 26, 530, RW - 52, { size: 19, color: C.mute, alpha: a * ease(t, 9.2) });
  }
  // safeguards
  const gp = card(ctx, RX, 628, RW, 312, seg(t, 10.0, 10.6), { accent: C.ember });
  if (gp > 0) {
    const a = inside(gp);
    text(ctx, 'Safeguards against gaming', RX + 26, 672, { size: 24, weight: 700, alpha: a });
    const g = ['Random back-checks with the account holder', 'Tiny same-day transactions are flagged', 'Suspicious patterns hold the payout'];
    g.forEach((s, k) => {
      const q = a * ease(t, 10.4 + k * 0.25, 0.3);
      icon(ctx, k === 2 ? 'lock' : 'shield', RX + 44, 718 + k * 44, 24, k === 2 ? C.ember : C.teal, q);
      text(ctx, s, RX + 70, 726 + k * 44, { size: 20, alpha: q });
    });
    const hq = a * ease(t, 11.6, 0.4);
    const held = data.ledger.held.length;
    chip(ctx, RX + 26, 880, `${held} payouts held · agent ${data.ledger.heldAgent}`, { color: C.ember, icon: 'lock', size: 20, alpha: hq });
    simTag(ctx, RX + RW - 24, 880, hq, 'SIMULATED', 'right');
  }
  if (t > 12.4) sweep(ctx, RX, 228, RW, 380, amb * 0.1, C.gold, 0.04);
};
