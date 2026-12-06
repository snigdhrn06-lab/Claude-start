// Chapters 08 to 10, following deck slides 7 to 9.
import { clamp, easeInOutCubic, easeInOutSine, easeOutCubic, easeOutExpo, h1, lerp, seg } from '../easing';
import { Cam, camXform, chip, drawPath, glow, hairline, icon, kineticText, panel, roundRect, shockwave, text } from '../kit';
import { drawMap, lightAt } from '../map';
import { C, hexA } from '../palette';
import { VW } from '../render';
import { fact, factNum } from '../../data/facts';
import type { SceneFn } from './types';
import { BX0, BX1, arrow, bounce, card, ease, header, impact, inside, para, scramble, simTag, snap, src, stageBg, sweep } from './stage';

const ARM_COL = [C.mute, C.teal, C.blue];
const ARM_NAME = ['Comparison', 'Setu via agents', 'Setu via SHGs'];

// ---------------------------------------------------------------- 08 Feasibility
export const pilotCh: SceneFn = ({ ctx, t, amb, data }) => {
  stageBg(ctx, amb, C.teal, 0.5);
  header(ctx, t, 'FEASIBILITY · DECK SLIDE 7', 'Prove it first, then scale in stages');
  // roadmap
  const RY = 228, RH = 220;
  const rp = card(ctx, BX0, RY, BX1 - BX0, RH, seg(t, 0.8, 1.4), { accent: C.teal });
  const yx = (y: number) => BX0 + 330 + ((y - 2027) / 4) * (BX1 - BX0 - 370);
  if (rp > 0) {
    const a = inside(rp);
    text(ctx, 'Roadmap', BX0 + 26, RY + 44, { size: 24, weight: 700, alpha: a });
    for (let y = 2027; y <= 2031; y++) {
      const x = yx(y);
      hairline(ctx, x, RY + 60, x, RY + RH - 20, `rgba(255,255,255,${0.08 * a})`);
      if (y < 2031) text(ctx, String(y), x + 8, RY + 52, { size: 18, font: 'mono', color: C.mute, alpha: a });
    }
    const stages: [string, number, number, string][] = [
      ['Stage 0 · record real reasons', 2027, 2027.95, C.blue],
      ['Stage 1 · randomised pilot', 2027.8, 2028.8, C.teal],
      ['Stage 2 · scale in pilot states', 2028.6, 2029.6, C.gold],
      ['Stage 3 · national, through SLBCs', 2029.5, 2031, C.green],
    ];
    stages.forEach(([n, s0, s1, col], k) => {
      const q = a * ease(t, 1.4 + k * 0.4, 0.4);
      const y = RY + 74 + k * 34;
      const w = (yx(s1) - yx(s0)) * easeOutExpo(seg(t, 1.4 + k * 0.4, 2.2 + k * 0.4));
      ctx.save(); ctx.globalAlpha = q; ctx.fillStyle = hexA(col, 0.75); roundRect(ctx, yx(s0), y, Math.max(4, w), 26, 6); ctx.fill(); ctx.restore();
      text(ctx, n, yx(s0) + 10, y + 20, { size: 18, weight: 700, color: '#0B0F1C', alpha: q, maxWidth: Math.max(10, w - 14) });
    });
    // DPDP marker
    const dq = a * ease(t, 3.2, 0.4);
    const dx = yx(2027 + (4 + 14 / 31) / 12);
    hairline(ctx, dx, RY + 64, dx, RY + RH - 14, hexA(C.ember, 0.8 * dq), 2, [4, 4]);
    text(ctx, `DPDP Rules · ${fact('dpdp_date').value}`, BX0 + 26, RY + 96, { size: 18, color: C.ember, alpha: dq });
    text(ctx, 'gates every stage', BX0 + 26, RY + 122, { size: 18, color: C.mute, alpha: dq });
    para(ctx, 'each stage starts only if the last one passed', BX0 + 26, RY + 164, 280, { size: 17, color: C.mute, alpha: dq });
  }
  // pilot design + chart
  const PY = 470, PW = 1060, PH = 330;
  const pp = card(ctx, BX0, PY, PW, PH, seg(t, 3.6, 4.2), { accent: C.gold });
  if (pp > 0) {
    const a = inside(pp);
    const [blocks, groups] = fact('pilot_design').value as readonly number[];
    text(ctx, `Pilot: ${blocks} blocks in Bihar and UP, ${groups} groups, randomised`, BX0 + 26, PY + 44, { size: 24, weight: 700, alpha: a });
    ARM_NAME.forEach((n, k) => chip(ctx, BX0 + 26 + k * 260, PY + 84, n, { color: ARM_COL[k], size: 18, alpha: a * ease(t, 4.2 + k * 0.15, 0.3) }));
    // chart: women's own use, by arm, with bands
    const P = data.pilot;
    const cx0 = BX0 + 80, cx1 = BX0 + PW - 40, cy0 = PY + PH - 50, cy1 = PY + 120;
    let lo = 1, hi = 0;
    P.series.forEach((s) => { lo = Math.min(lo, ...s.lo); hi = Math.max(hi, ...s.hi); });
    const yv = (v: number) => lerp(cy0, cy1, (v - lo) / Math.max(1e-6, hi - lo));
    const xv = (k: number) => lerp(cx0, cx1, k / Math.max(1, P.months.length - 1));
    const lp = easeInOutCubic(seg(t, 4.8, 7.4));
    hairline(ctx, cx0, cy0, cx1, cy0, `rgba(255,255,255,${0.15 * a})`);
    text(ctx, "women's own use", cx0, cy0 + 30, { size: 17, color: C.mute, alpha: a });
    simTag(ctx, cx1, cy0 + 26, a, 'SIMULATED PILOT', 'right');
    P.series.forEach((s, k) => {
      const n = Math.max(2, Math.ceil(s.mean.length * lp));
      ctx.save();
      ctx.globalAlpha = a * 0.18;
      ctx.fillStyle = ARM_COL[k];
      ctx.beginPath();
      for (let i = 0; i < n; i++) ctx.lineTo(xv(i), yv(s.hi[i]));
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(xv(i), yv(s.lo[i]));
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = a;
      ctx.strokeStyle = ARM_COL[k];
      ctx.lineWidth = k === 0 ? 3.5 : 2.5;
      ctx.beginPath();
      for (let i = 0; i < n; i++) ctx.lineTo(xv(i), yv(s.mean[i]));
      ctx.stroke();
      ctx.restore();
      if (lp >= 1) glow(ctx, xv(s.mean.length - 1), yv(s.mean[s.mean.length - 1]), 30, ARM_COL[k], a * (0.6 + 0.3 * Math.sin(amb * 3 + k)));
    });
    const pw = data.power;
    text(ctx, `detects about ${(pw.mde * 100).toFixed(1)} points · ${pw.areas} agent areas`, BX0 + PW - 26, PY + 92, { size: 18, color: C.mute, align: 'right', alpha: a * ease(t, 7.4), font: 'mono' });
  }
  // budget donut
  const DX = BX0 + PW + 28, DW = BX1 - DX;
  const dp = card(ctx, DX, PY, DW, PH, seg(t, 7.6, 8.2), { accent: C.gold });
  if (dp > 0) {
    const a = inside(dp);
    const v = fact('pilot_cost').value as readonly number[];
    text(ctx, 'Pilot budget', DX + 26, PY + 44, { size: 24, weight: 700, alpha: a });
    const cx = DX + 150, cy = PY + 190, R = 92;
    const parts: [string, number, string][] = [['Engineering', v[1], C.blue], ['Cloud', v[2], C.teal], ['Evaluation', v[3], '#B388FF'], ['Agent rewards', v[4], C.gold]];
    const tot = v[1] + v[2] + v[3] + v[4];
    let a0 = -Math.PI / 2;
    const sp = easeOutExpo(seg(t, 8.0, 9.4));
    parts.forEach(([n, x, col], k) => {
      const a1 = a0 + (x / tot) * Math.PI * 2 * sp;
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 28; ctx.beginPath(); ctx.arc(cx, cy, R, a0 + 0.02, Math.max(a0 + 0.02, a1 - 0.02)); ctx.stroke(); ctx.restore();
      a0 = a1;
      const q = a * ease(t, 8.4 + k * 0.15, 0.3);
      ctx.save(); ctx.globalAlpha = q; ctx.fillStyle = col; ctx.fillRect(DX + 290, PY + 110 + k * 46, 14, 14); ctx.restore();
      text(ctx, `${n}`, DX + 314, PY + 123 + k * 46, { size: 19, alpha: q });
      text(ctx, `₹${x} L`, DX + DW - 26, PY + 123 + k * 46, { size: 19, weight: 700, align: 'right', alpha: q, font: 'mono' });
    });
    text(ctx, `₹${(v[0] / 100).toFixed(2)}`, cx, cy + 4, { size: 34, weight: 800, align: 'center', color: C.gold, alpha: a });
    text(ctx, 'crore', cx, cy + 32, { size: 18, align: 'center', color: C.mute, alpha: a });
    src(ctx, 'pilot_cost', DX + 26, PY + PH - 20, a, 'left', 16);
  }
  // who owns what
  const owners: [string, string, any][] = [
    ['NABARD', 'fund', 'coin'],
    ['RBIH', 'container in each bank', 'shield'],
    ['PSBs + RRBs', `${fact('psb_rrb_share').value}% of accounts`, 'bank'],
    ['NPCI / PFMS', 'optional look-ups', 'card'],
    ['BC agents, SHGs', 'the visits', 'agent'],
    ['DFS / SLBC', 'the scorecard', 'book'],
  ];
  const oa = ease(t, 11.0, 0.4);
  if (oa > 0) text(ctx, 'Who owns what', BX0, 846, { size: 22, weight: 700, alpha: oa });
  const OW = (BX1 - BX0 - 5 * 14) / 6;
  owners.forEach(([n, d, ic], k) => {
    const q = bounce(t, 11.2 + k * 0.2);
    if (q <= 0) return;
    const x = BX0 + k * (OW + 14), y = 862;
    ctx.save();
    ctx.translate(x + OW / 2, y + 40);
    const s = clamp(q, 0, 1.12);
    ctx.scale(s, s);
    panel(ctx, -OW / 2, -40, OW, 80, { r: 12 });
    icon(ctx, ic, -OW / 2 + 30, 0, 26, C.teal, 1);
    text(ctx, n, -OW / 2 + 56, -6, { size: 20, weight: 700, maxWidth: OW - 66 });
    text(ctx, d, -OW / 2 + 56, 20, { size: 16, color: C.mute, maxWidth: OW - 66 });
    ctx.restore();
  });
};

// ---------------------------------------------------------------- 09 Impact and the stop rule
export const impactCh: SceneFn = ({ ctx, fx, t, amb }) => {
  stageBg(ctx, amb, C.gold, 0.4);
  header(ctx, t, 'IMPACT · DECK SLIDE 8', 'About 18 lakh accounts kept in use a year');
  // funnel
  const f = fact('impact_funnel').value as readonly number[];
  const rows: [string, number, string][] = [
    ['go quiet each year', f[0], C.ember],
    ['after removing duplicates', f[1], C.paper],
    ['Setu can reach', f[2], C.teal],
    ['kept in use (mid case)', f[3], C.gold],
  ];
  const FX0 = BX0, FW = 860;
  const fp = card(ctx, FX0, 228, FW, 400, seg(t, 0.8, 1.4), { accent: C.gold });
  if (fp > 0) {
    const a = inside(fp);
    text(ctx, 'From quiet to kept in use, per year', FX0 + 26, 272, { size: 24, weight: 700, alpha: a });
    rows.forEach(([l, v, col], k) => {
      const q = a * ease(t, 1.2 + k * 0.8, 0.4);
      const y = 300 + k * 74;
      const w = Math.max(330, (FW - 80) * Math.sqrt(v / f[0])) * easeOutExpo(seg(t, 1.2 + k * 0.8, 2.0 + k * 0.8));
      const x = FX0 + FW / 2 - w / 2;
      ctx.save(); ctx.globalAlpha = q; const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, hexA(col, 0.25)); g.addColorStop(0.5, hexA(col, 0.75)); g.addColorStop(1, hexA(col, 0.25));
      ctx.fillStyle = g; roundRect(ctx, x, y, Math.max(4, w), 56, 10); ctx.fill(); ctx.restore();
      const label = v >= 0.5 ? `${v.toFixed(2)} crore` : `${Math.round(v * 100)} lakh`;
      text(ctx, label, FX0 + FW / 2, y + 26, { size: 26, weight: 800, align: 'center', alpha: q, color: k === 3 ? '#1A1206' : C.paper });
      text(ctx, l, FX0 + FW / 2, y + 48, { size: 17, align: 'center', alpha: q, color: k === 3 ? '#1A1206' : C.paper });
      // particles falling through the funnel
      if (k < 3 && q > 0.5) for (let j = 0; j < 14; j++) {
        const u = ((amb + t) * 0.6 + h1(j * 9 + k)) % 1;
        const px = FX0 + FW / 2 + (h1(j * 5 + k) - 0.5) * w * (1 - u * 0.4);
        fx.pt(px, y + 56 + u * 18, 255, 210, 140, 0.6 * q, 2);
      }
    });
    fx.flush(ctx, 1.0);
    src(ctx, 'impact_funnel', FX0 + 26, 610, a, 'left', 16);
  }
  // headline cost
  const hp = snap(t, 5.2, 0.4);
  if (hp > 0) {
    impact(ctx, FX0 + FW + 260, 300, seg(t, 5.2, 6.2), C.gold, 1.2);
    const sc = fact('impact_scenarios').value as readonly number[];
    text(ctx, scramble(`₹${sc[7]}`, seg(t, 5.2, 6.0), 7), FX0 + FW + 40, 340, { size: 110, weight: 800, color: C.gold, alpha: hp, shadow: 'rgba(246,185,74,0.45)' });
    text(ctx, 'per account kept in use, mid case', FX0 + FW + 40, 380, { size: 22, alpha: hp });
    text(ctx, `vs about ₹${fact('open_cost').value} to open one`, FX0 + FW + 40, 412, { size: 22, color: C.mute, alpha: hp });
    src(ctx, 'open_cost', FX0 + FW + 40, 440, hp, 'left', 16);
  }
  // scenarios
  const SX = FX0 + FW + 28, SW = BX1 - SX;
  const sp = card(ctx, SX, 470, SW, 250, seg(t, 7.2, 7.8), { accent: C.teal });
  if (sp > 0) {
    const a = inside(sp);
    const v = fact('impact_scenarios').value as readonly number[];
    text(ctx, 'Five scenarios: lakh accounts a year, cost each', SX + 26, 512, { size: 22, weight: 700, alpha: a });
    const bw = (SW - 52 - 4 * 24) / 5;
    for (let k = 0; k < 5; k++) {
      const q = a * ease(t, 7.6 + k * 0.15, 0.3);
      const h = 100 * (v[k] / 38) * easeOutExpo(seg(t, 7.6 + k * 0.15, 8.6 + k * 0.15));
      const x = SX + 26 + k * (bw + 24), base = 640;
      const col = k === 2 ? C.gold : C.teal;
      ctx.save(); ctx.globalAlpha = q; ctx.fillStyle = hexA(col, k === 2 ? 0.95 : 0.55); roundRect(ctx, x, base - h, bw, Math.max(3, h), 6); ctx.fill(); ctx.restore();
      text(ctx, v[k].toFixed(1), x + bw / 2, base - h - 10, { size: 20, weight: 700, align: 'center', alpha: q });
      const cost = v[5 + k];
      text(ctx, `₹${cost.toLocaleString('en-IN')}`, x + bw / 2, base + 26, { size: 19, font: 'mono', align: 'center', color: cost > factNum('open_cost') ? C.ember : C.green, alpha: q });
    }
    text(ctx, `green: cheaper than the ₹${fact('open_cost').value} it cost to open the account`, SX + 26, 704, { size: 16, color: C.mute, alpha: a * ease(t, 8.6) });
  }
  // stop rule flowchart
  const QY = 652;
  const qp = card(ctx, BX0, QY + 0, FW, 288, seg(t, 10.2, 10.8), { accent: C.ember });
  if (qp > 0) {
    const a = inside(qp);
    text(ctx, 'The stop rule', BX0 + 26, QY + 42, { size: 24, weight: 700, color: C.ember, alpha: a });
    const box = (x: number, y: number, w: number, s: string, col: string, q: number) => {
      ctx.save(); ctx.globalAlpha = q; roundRect(ctx, x, y, w, 64, 12); ctx.fillStyle = hexA(col, 0.12); ctx.fill(); ctx.strokeStyle = hexA(col, 0.7); ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      para(ctx, s, x + 16, y + 28, w - 32, { size: 18, alpha: q, lh: 22, weight: 600 });
    };
    const q1 = a * ease(t, 10.6, 0.3), q2 = a * ease(t, 11.2, 0.3), q3 = a * ease(t, 11.8, 0.3), q4 = a * ease(t, 12.2, 0.3);
    box(BX0 + 26, QY + 70, 250, 'Her own use up vs the comparison group?', C.paper, q1);
    arrow(ctx, BX0 + 282, QY + 102, BX0 + 318, QY + 102, q2, C.green, { w: 2.5 });
    text(ctx, 'yes', BX0 + 286, QY + 92, { size: 16, color: C.green, alpha: q2 });
    box(BX0 + 324, QY + 70, 250, 'Causes right in at least 70%?', C.paper, q2);
    arrow(ctx, BX0 + 580, QY + 102, BX0 + 616, QY + 102, q3, C.green, { w: 2.5 });
    text(ctx, 'yes', BX0 + 584, QY + 92, { size: 16, color: C.green, alpha: q3 });
    box(BX0 + 622, QY + 70, 212, 'Expand to the next stage', C.green, q3);
    arrow(ctx, BX0 + 150, QY + 140, BX0 + 150, QY + 186, q4, C.ember, { w: 2.5 });
    arrow(ctx, BX0 + 450, QY + 140, BX0 + 450, QY + 186, q4, C.ember, { w: 2.5 });
    text(ctx, 'no', BX0 + 160, QY + 168, { size: 16, color: C.ember, alpha: q4 });
    text(ctx, 'no', BX0 + 460, QY + 168, { size: 16, color: C.ember, alpha: q4 });
    box(BX0 + 26, QY + 192, 548, 'Stop, or fix and re-test. It does not scale.', C.ember, q4);
  }
  // national cost and deposits
  const na = ease(t, 12.8, 0.4);
  if (na > 0) {
    const [lo, hi] = fact('national_cost').value as readonly number[];
    const [c0, c1] = fact('cost_per_account').value as readonly number[];
    panel(ctx, SX, 742, SW, 198, { alpha: na });
    text(ctx, `₹${lo} to ${hi} crore a year nationally`, SX + 26, 788, { size: 26, weight: 800, alpha: na });
    text(ctx, `₹${c0} to ₹${c1} per account across the cases`, SX + 26, 822, { size: 20, color: C.mute, alpha: na });
    text(ctx, `up to about ₹${fact('deposits_upper').value} crore extra deposits a year (upper bound)`, SX + 26, 862, { size: 20, color: C.goldSoft, alpha: na });
    src(ctx, 'national_cost', SX + 26, 912, na, 'left', 16);
  }
};

// ---------------------------------------------------------------- 10 Close
const CCAM: Cam = { cx: 520, cy: 322, zoom: 0.62 };
const CC = { x: 600, y: 600 };

export const closeCh: SceneFn = ({ ctx, fx, t, amb, data, cache }) => {
  stageBg(ctx, amb, C.gold, 0.2);
  const mf = lerp(24, 42, easeInOutSine(seg(t, 0.6, 4.4)));
  const { s, tx, ty } = camXform(CCAM, CC.x, CC.y);
  const ma = ease(t, 0.2, 0.6);
  drawMap(ctx, CCAM, data, { alpha: ma * 0.8, month: 42, rails: 0.5, cx: CC.x, cy: CC.y });
  const n = data.n;
  const goldBoost = seg(t, 4.4, 5.4);
  for (let i = 0; i < n; i++) {
    const c = lightAt(data.lightSetu, i, mf);
    const tw = 1 + 0.25 * Math.sin(amb * 2 + cache.phase[i] * 30) * goldBoost;
    fx.pt(tx + data.ax[i] * s, ty + data.ay[i] * s, c[0], c[1], c[2], c[3] * ma * 0.55 * tw);
  }
  // the bridge over the district
  const bp = easeInOutCubic(seg(t, 4.2, 6.4));
  const B = cache.bridgePts.map(([x, y]) => [lerp(140, 1100, (x - 260) / 1400), lerp(860, 860 - (770 - y) * 0.55, 1)] as [number, number]);
  if (bp > 0) {
    ctx.save();
    ctx.strokeStyle = hexA(C.gold, 0.25);
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    drawPath(ctx, B, bp);
    ctx.strokeStyle = C.goldSoft;
    ctx.lineWidth = 3;
    drawPath(ctx, B, bp);
    ctx.restore();
    for (let k = 0; k < 40; k++) {
      const u = ((amb + t) * 0.1 + k / 40) % 1;
      if (u > bp) continue;
      const idx = Math.min(B.length - 2, Math.floor(u * (B.length - 1)));
      fx.pt(B[idx][0], B[idx][1], 255, 230, 160, 0.9, 2);
    }
  }
  fx.flush(ctx, 1.2);
  if (t > 4.4) impact(ctx, 620, 600, seg(t, 4.4, 5.6), C.gold, 1.6);
  // title and quote on the right
  const RX = 1180;
  // Devanagari is drawn whole (per-letter animation would split its vowel signs)
  const da = snap(t, 4.6, 0.6);
  if (da > 0) {
    ctx.save(); ctx.translate(RX, 300); const sc = 1.15 - 0.15 * da; ctx.scale(sc, sc);
    text(ctx, 'सेतु', 0, 0, { size: 110, weight: 700, font: 'deva', color: C.gold, alpha: da, shadow: 'rgba(246,185,74,0.5)' });
    ctx.restore();
  }
  kineticText(ctx, 'Setu', RX + 240, 300, seg(t, 4.8, 5.6), { size: 120, weight: 800, color: C.paper });
  const q1 = ease(t, 5.8, 0.6), q2 = ease(t, 6.6, 0.6);
  text(ctx, 'India has solved access.', RX, 384, { size: 34, weight: 700, alpha: q1 });
  text(ctx, 'The next step is use.', RX, 428, { size: 34, weight: 700, alpha: q1 });
  text(ctx, 'Setu makes the system count,', RX, 486, { size: 34, weight: 700, color: C.gold, alpha: q2 });
  text(ctx, 'and act on, use.', RX, 530, { size: 34, weight: 700, color: C.gold, alpha: q2 });
  const pillars: [string, string, string][] = [
    ['01', 'Diagnose', 'a likely cause for every quiet account'],
    ['02', 'Fix', 'the matching fix, on a rail that exists'],
    ['03', 'Payoff', `7 to 38 lakh accounts a year at ₹${factNum('cost_per_account', 0)} to ₹${factNum('cost_per_account', 1)}`],
  ];
  pillars.forEach(([k1, k2, k3], k) => {
    const y = 596 + k * 100;
    const p = card(ctx, RX, y, BX1 - RX, 90, seg(t, 8.2 + k * 0.3, 8.8 + k * 0.3), { accent: C.gold });
    if (p <= 0) return;
    const a = inside(p);
    text(ctx, k1, RX + 26, y + 56, { size: 34, weight: 800, font: 'mono', color: C.gold, alpha: a });
    text(ctx, k2, RX + 100, y + 42, { size: 26, weight: 800, alpha: a });
    text(ctx, k3, RX + 100, y + 72, { size: 19, color: C.mute, alpha: a, maxWidth: BX1 - RX - 130 });
  });
  const ta = ease(t, 10, 0.6);
  text(ctx, 'Team 159 Souls · Christ University', BX0, 270, { size: 18, font: 'mono', color: C.mute, alpha: ta });
  simTag(ctx, BX0, 228, ma, 'SIMULATED DISTRICT · 18 MONTHS OF SETU');
  text(ctx, 'From accounts opened to accounts used', BX0, 186, { size: 30, weight: 700, alpha: ease(t, 1.0, 0.5) });
};
