// Chapters 04 and 05.
import { clamp, easeInOutCubic, easeOutBack, easeOutCubic, easeInCubic, h1, inOut, lerp, seg } from '../easing';
import { chip, countUp, drawPath, fillBg, fmt, glow, hairline, icon, kineticText, panel, pct, roundRect, source, text } from '../kit';
import { C, CAUSE_COLORS, hexA } from '../palette';
import { CAUSE_ICONS, IconName } from '../../ui/iconPaths';
import { CAUSE_LABEL, CAUSES } from '../../sim/assumptions';
import { TESTS } from '../../sim/model';
import type { SceneFn } from './types';

type Ctx = CanvasRenderingContext2D;

// ---------------------------------------------------------------- 04 The gap
const GAP_PANELS: { title: string; sees: string; icon: IconName; x: number; y: number }[] = [
  { title: 'Bank', sees: 'Transactions, balances, its own agents’ failure logs', icon: 'bank', x: 330, y: 250 },
  { title: 'NPCI', sees: 'Which account each DBT payment is mapped to', icon: 'moved', x: 1170, y: 250 },
  { title: 'Government (PFMS)', sees: 'Who has left a scheme', icon: 'rupeeSlash', x: 330, y: 610 },
  { title: 'Local agent', sees: 'Who is in the village, and why she stopped', icon: 'agent', x: 1170, y: 610 },
];
const PW = 420, PH = 210;

function miniVisual(ctx: Ctx, k: number, x: number, y: number, t: number, a: number) {
  ctx.save();
  ctx.globalAlpha *= a;
  if (k === 0) {
    for (let i = 0; i < 14; i++) {
      const h = 10 + h1(i + 3) * 34;
      ctx.fillStyle = i > 9 ? hexA(C.ember, 0.8) : hexA(C.gold, 0.8);
      ctx.fillRect(x + i * 14, y + 44 - h, 8, h);
    }
  } else if (k === 1) {
    ctx.strokeStyle = hexA(C.blue, 0.9);
    ctx.lineWidth = 2;
    roundRect(ctx, x, y + 6, 60, 34, 8); ctx.stroke();
    roundRect(ctx, x + 130, y + 6, 60, 34, 8); ctx.stroke();
    const p = (t * 0.6) % 1;
    hairline(ctx, x + 62, y + 23, x + 128, y + 23, hexA(C.blue, 0.6), 2, [5, 5]);
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x + 62 + p * 66, y + 23, 4, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'old', x + 30, y + 60, { size: 13, color: C.mute, align: 'center', font: 'mono' });
    text(ctx, 'new', x + 160, y + 60, { size: 13, color: C.mute, align: 'center', font: 'mono' });
  } else if (k === 2) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, y + i * 16, 150, 8);
      if (i === 1) { ctx.fillStyle = hexA(C.ember, 0.9); ctx.fillRect(x + 160, y + i * 16 - 2, 30, 12); }
    }
  } else {
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = i % 7 === 2 ? C.ember : C.gold;
      ctx.globalAlpha = a * 0.85;
      ctx.beginPath(); ctx.arc(x + h1(i * 2) * 190, y + h1(i * 2 + 1) * 46, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export const theGap: SceneFn = ({ ctx, t, data }) => {
  fillBg(ctx);
  const shrink = easeInOutCubic(seg(t, 12.5, 14.5));
  ctx.save();
  // panels move to the left half and shrink when the deadlines arrive
  const sc = lerp(1, 0.62, shrink);
  ctx.translate(lerp(0, -170, shrink), lerp(0, 120, shrink));
  ctx.translate(960 * (1 - sc), 540 * (1 - sc) * 0.6);
  ctx.scale(sc, sc);
  const centers = GAP_PANELS.map((p) => [p.x + PW / 2, p.y + PH / 2] as [number, number]);
  // broken links
  const la = seg(t, 5, 7.5);
  if (la > 0) {
    const pairs = [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3], [1, 2]];
    pairs.forEach(([a, b], k) => {
      const [x1, y1] = centers[a], [x2, y2] = centers[b];
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const gapP = seg(t, 7.5 + k * 0.25, 8.5 + k * 0.25);
      const g = 26 * easeOutCubic(gapP);
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
      const ux = dx / L, uy = dy / L;
      ctx.save();
      ctx.globalAlpha = la * 0.8;
      ctx.strokeStyle = 'rgba(244,239,230,0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 9]);
      ctx.lineDashOffset = -t * 24;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(mx - ux * g, my - uy * g); ctx.moveTo(mx + ux * g, my + uy * g); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.restore();
      if (gapP > 0) icon(ctx, 'cross', mx, my, 26, C.ember, gapP, 2.6);
    });
  }
  GAP_PANELS.forEach((p, k) => {
    const a = easeOutCubic(seg(t, 0.8 + k * 0.9, 2.2 + k * 0.9));
    if (a <= 0) return;
    const bob = Math.sin(t * 0.8 + k * 1.7) * 6;
    const y = p.y + bob + (1 - a) * 30;
    panel(ctx, p.x, y, PW, PH, { alpha: a });
    icon(ctx, p.icon, p.x + 44, y + 50, 34, C.teal, a);
    text(ctx, p.title, p.x + 78, y + 60, { size: 30, weight: 700, alpha: a });
    text(ctx, 'SEES ONLY', p.x + 32, y + 104, { size: 13, font: 'mono', color: C.mute, tracking: 2, alpha: a });
    text(ctx, p.sees, p.x + 32, y + 132, { size: 19, color: C.paper, alpha: a, maxWidth: PW - 60 });
    miniVisual(ctx, k, p.x + 32, y + 146, t, a);
  });
  const ca = seg(t, 9, 10.5) * (1 - shrink);
  if (ca > 0) {
    text(ctx, 'Nobody sees the whole account', 960, 498, { size: 30, weight: 700, align: 'center', alpha: ca });
    text(ctx, 'so nobody can tell why it went quiet', 960, 536, { size: 21, color: C.mute, align: 'center', alpha: ca });
  }
  ctx.restore();

  // deadlines
  const cards = [
    { k: 'NSFI II.2 and I.3', d: 'Identify underserved segments. Fix BC remuneration.', due: 'Due Dec 2026', col: C.gold },
    { k: 'NSFI II.3(d)', d: 'A default overdraft after regular operation.', due: 'Due Dec 2028', col: C.goldSoft },
    { k: 'DFS saturation campaign', d: 'Every eligible adult banked and using it.', due: '21 Oct to 31 Dec 2026', col: C.gold },
  ];
  cards.forEach((c, k) => {
    const a = easeOutCubic(seg(t, 13.5 + k * 1.1, 15 + k * 1.1));
    if (a <= 0) return;
    const x = 1040 + (1 - a) * 220, y = 150 + k * 168;
    panel(ctx, x, y, 760, 140, { alpha: a });
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = c.col; ctx.fillRect(x, y + 22, 4, 96); ctx.restore();
    text(ctx, c.k, x + 34, y + 52, { size: 28, weight: 700, alpha: a });
    text(ctx, c.d, x + 34, y + 88, { size: 19, color: C.mute, alpha: a });
    chip(ctx, x + 730, y + 50, c.due, { color: c.col, size: 17, align: 'right', alpha: a, mono: true });
  });
  if (seg(t, 14, 16) > 0) source(ctx, 'RBI National Strategy for Financial Inclusion 2025-30 · DFS', 1074, 664, seg(t, 16, 17.5));
  // timeline
  const tl = seg(t, 17, 19);
  if (tl > 0) {
    const x0 = 1040, x1 = 1800, y = 760;
    const mx = (d: number) => x0 + ((d - 2026.75) / (2029.0 - 2026.75)) * (x1 - x0); // year fraction
    ctx.save();
    ctx.globalAlpha = tl;
    hairline(ctx, x0, y, x1, y, 'rgba(255,255,255,0.25)', 2);
    ctx.fillStyle = hexA(C.gold, 0.25);
    ctx.fillRect(mx(2026.8), y - 7, mx(2027.0) - mx(2026.8), 14);
    for (const [d, lab] of [[2026.75, 'Oct 2026'], [2027.0, 'Jan 2027'], [2028.0, 'Jan 2028'], [2029.0, 'Jan 2029']] as [number, string][]) {
      hairline(ctx, mx(d), y - 6, mx(d), y + 6, 'rgba(255,255,255,0.4)', 1.5);
      text(ctx, lab, mx(d), y + 34, { size: 15, font: 'mono', color: C.mute, align: 'center' });
    }
    const due = [[2026.99, C.gold], [2028.99, C.goldSoft]] as [number, string][];
    due.forEach(([d, col]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(mx(d), y, 7, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
    const here = mx(2026.96);
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    glow(ctx, here, y, 40, C.paper, tl * (0.4 + 0.4 * pulse));
    ctx.save(); ctx.globalAlpha = tl; ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(here, y, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    text(ctx, 'We are here · 16 Dec 2026', here, y - 26, { size: 18, weight: 700, align: 'center', alpha: tl });
  }
  void data;
};

// ---------------------------------------------------------------- 05 Setu's monthly cycle
const STEPS = ['Extract', 'Features', 'Score', 'Cause', 'Privacy', 'Route'];
const STEP_T = [2, 14, 24, 50, 62, 78, 80];

function stepper(ctx: Ctx, t: number) {
  const x0 = 360, x1 = 1560, y = 96;
  const active = STEP_T.findIndex((s, k) => t >= s && t < STEP_T[k + 1]);
  hairline(ctx, x0, y, x1, y, 'rgba(255,255,255,0.12)', 2);
  const prog = clamp((t - STEP_T[0]) / (STEP_T[6] - STEP_T[0]));
  hairline(ctx, x0, y, x0 + (x1 - x0) * Math.min(1, (active + seg(t, STEP_T[active] ?? 0, STEP_T[active + 1] ?? 1)) / 5), y, hexA(C.paper, 0.6), 2);
  STEPS.forEach((s, k) => {
    const x = x0 + (k / 5) * (x1 - x0);
    const done = k < active || (k === 5 && t >= 79.5);
    const cur = k === active;
    if (cur) {
      glow(ctx, x, y, 34, C.gold, 0.7 + 0.3 * Math.sin(t * 5));
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.save();
      ctx.fillStyle = done ? C.paper : '#070B18';
      ctx.strokeStyle = done ? C.paper : 'rgba(244,239,230,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    text(ctx, s, x, y + 38, { size: 19, weight: cur ? 700 : 500, align: 'center', color: cur ? C.goldSoft : done ? C.paper : C.mute });
  });
  void prog;
}

const COLS = [
  { k: 'id', label: 'Account', w: 200 }, { k: 'village', label: 'Village', w: 120 }, { k: 'credits', label: 'Credits ₹', w: 150 }, { k: 'dbt', label: 'DBT', w: 90 },
  { k: 'self', label: 'Own txns', w: 130 }, { k: 'assisted', label: 'Assisted', w: 130 }, { k: 'fail', label: 'Auth fails', w: 140 }, { k: 'otp', label: 'OTP blocked', w: 160 }, { k: 'balance', label: 'Balance ₹', w: 170 },
] as const;

function extractScene(ctx: Ctx, t: number, data: Parameters<SceneFn>[0]['data']) {
  const a = seg(t, 2.5, 4) * (1 - seg(t, 17.5, 19));
  if (a <= 0) return;
  const X = 210, Y = 190, W = 1500, H = 640;
  panel(ctx, X, Y, W, H, { alpha: a });
  text(ctx, 'Monthly extract · month 24', X + 36, Y + 52, { size: 26, weight: 700, alpha: a });
  text(ctx, 'the extract banks already build for RBI’s inoperative-account reporting', X + W - 36, Y + 52, { size: 18, color: C.mute, align: 'right', alpha: a });
  const rowsRead = countUp(data.n, seg(t, 3, 12));
  text(ctx, `rows read  ${rowsRead}`, X + 36, Y + H - 26, { size: 17, font: 'mono', color: C.teal, alpha: a });
  text(ctx, 'IDs masked', X + W - 36, Y + H - 26, { size: 15, font: 'mono', color: C.mute, align: 'right', alpha: a });
  const hy = Y + 100;
  let cx = X + 36;
  const colX: number[] = [];
  COLS.forEach((c, k) => {
    colX.push(cx);
    const lit = seg(t, 14 + k * 0.33, 14.6 + k * 0.33);
    if (lit > 0) {
      ctx.save(); ctx.globalAlpha = a * lit * 0.6; ctx.fillStyle = hexA(C.teal, 0.18); ctx.fillRect(cx - 10, hy - 26, c.w - 6, H - 150); ctx.restore();
    }
    text(ctx, c.label, cx, hy, { size: 15, font: 'mono', color: lit > 0.5 ? C.teal : C.mute, alpha: a });
    cx += c.w;
  });
  hairline(ctx, X + 24, hy + 14, X + W - 24, hy + 14, hexA(C.paper, 0.1 * a));
  ctx.save();
  ctx.beginPath(); ctx.rect(X, hy + 18, W, H - 168); ctx.clip();
  const rowH = 38;
  const off = Math.max(0, t - 3) * 5.5;
  const first = Math.floor(off);
  for (let r = first; r < first + 14; r++) {
    const row = data.extractRows[r % data.extractRows.length];
    const y = hy + 18 + (r - off) * rowH + 28 + (H - 168) - 14 * rowH;
    const fresh = clamp(1 - (r - off + 14 - 13.2));
    if (fresh > 0) { ctx.save(); ctx.globalAlpha = a * fresh * 0.5; ctx.fillStyle = hexA(C.teal, 0.25); ctx.fillRect(X + 24, y - 26, W - 48, rowH - 4); ctx.restore(); }
    const vals = [row.id, row.village, fmt(row.credits), row.dbt ? 'yes' : 'no', String(row.self), String(row.assisted), String(row.fail), String(row.otp), fmt(row.balance)];
    vals.forEach((v, k) => {
      const warn = (k === 6 && row.fail > 0) || (k === 7 && row.otp > 0) || (k === 4 && row.self === 0);
      text(ctx, v, colX[k], y, { size: 18, font: 'mono', color: warn ? C.ember : C.paper, alpha: a * 0.92 });
    });
  }
  ctx.restore();
}

function featureScene(ctx: Ctx, t: number, data: Parameters<SceneFn>[0]['data']) {
  const a = seg(t, 17.5, 19.5) * (1 - seg(t, 23.5, 25));
  if (a <= 0) return;
  const rows = data.heat.rows;
  const nc = rows[0].length;
  const X = 300, Y = 270, cw = 1320 / nc, ch = 13;
  text(ctx, '31 features per account', X, Y - 80, { size: 34, weight: 800, font: 'display', alpha: a });
  text(ctx, 'Tier 1, the bank’s own data, is on by default. Tier 2 and Tier 3 are optional.', X, Y - 44, { size: 19, color: C.mute, alpha: a });
  const groups: [string, number, number][] = [['Own transactions', 0, 4], ['Authentication', 4, 8], ['Money and DBT', 8, 14], ['Agent', 14, 16], ['Profile', 16, 23], ['Recent history', 23, 29], ['T2', 29, 30], ['T3', 30, 31]];
  groups.forEach(([g, s, e]) => {
    text(ctx, g, X + s * cw + 2, Y - 12, { size: 14, font: 'mono', color: s >= 29 ? C.blue : C.teal, alpha: a });
    hairline(ctx, X + s * cw + 2, Y - 4, X + e * cw - 4, Y - 4, hexA(s >= 29 ? C.blue : C.teal, 0.6 * a), 2);
  });
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < nc; c++) {
      const sweep = seg(t, 18.5 + c * 0.06 + r * 0.01, 19.4 + c * 0.06 + r * 0.01);
      if (sweep <= 0) continue;
      const v = rows[r][c];
      const tier23 = c >= 29;
      ctx.fillStyle = tier23 ? `rgba(91,124,255,${0.08 + 0.25 * v})` : `rgba(53,208,186,${0.06 + 0.8 * v})`;
      ctx.globalAlpha = a * sweep;
      ctx.fillRect(X + c * cw + 1, Y + r * ch + 1, cw - 2, ch - 2);
    }
  }
  ctx.globalAlpha = 1;
  text(ctx, '40 sample accounts shown · values scaled per column · month 24', X, Y + rows.length * ch + 36, { size: 16, font: 'mono', color: C.mute, alpha: a });
}

/** Deterministic dot layout for the risk histogram. */
interface Dot { x: number; y: number; bin: number; pos: boolean; cause: number }
const dotCache = new WeakMap<object, Dot[]>();
function scoreDots(data: Parameters<SceneFn>[0]['data']): Dot[] {
  const key = data.tiers[0];
  let dots = dotCache.get(key);
  if (dots) return dots;
  dots = [];
  const { bins, posBins } = data.tiers[0].hist;
  const total = bins.reduce((s, x) => s + x, 0);
  const X = 200, W = 900, base = 800;
  const bw = W / bins.length;
  const byCause = data.live[0].explain.byCause;
  const totC = byCause.reduce((s, x) => s + x, 0) || 1;
  const cum: number[] = [];
  let acc = 0;
  for (const c of byCause) { acc += c / totC; cum.push(acc); }
  let idx = 0;
  bins.forEach((b, k) => {
    const nd = Math.round(Math.sqrt(b / total) * 140);
    const npos = Math.round((posBins[k] / Math.max(1, b)) * nd);
    for (let j = 0; j < nd; j++) {
      const col = j % 3, row = Math.floor(j / 3);
      const u = h1(idx * 7 + 3);
      let cause = cum.findIndex((c) => u <= c);
      if (cause < 0) cause = 5;
      dots.push({ x: X + k * bw + 5 + col * 6.2, y: base - row * 6.2 - 4, bin: k, pos: j < npos, cause });
      idx++;
    }
  });
  dotCache.set(key, dots);
  return dots;
}

function scoreScene(ctx: Ctx, t: number, data: Parameters<SceneFn>[0]['data'], causeStage: boolean) {
  const a = seg(t, 24, 25.5) * (1 - seg(t, 37.5, 38.5));
  const dots = scoreDots(data);
  const thr = data.threshold;
  const X = 200, W = 900, base = 800;
  const tx = X + thr * W;
  const r = data.tiers[0];
  if (a > 0 || causeStage) {
    // panel + axis
    const pa = causeStage ? 1 - seg(t, 50, 52) : a;
    if (pa > 0) {
      text(ctx, 'Risk of going quiet in the next 12 months', X, 230, { size: 30, weight: 800, font: 'display', alpha: pa });
      text(ctx, 'each dot is a group of accounts at month 24 · square-root scale', X, 264, { size: 17, color: C.mute, alpha: pa });
      hairline(ctx, X, base + 6, X + W, base + 6, hexA(C.paper, 0.25 * pa), 1.5);
      for (let k = 0; k <= 4; k++) text(ctx, (k / 4).toFixed(2), X + (k / 4) * W, base + 32, { size: 15, font: 'mono', color: C.mute, align: 'center', alpha: pa });
      // legend
      ctx.save(); ctx.globalAlpha = pa;
      ctx.fillStyle = C.ember; ctx.beginPath(); ctx.arc(X + 8, base + 66, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(X + 330, base + 66, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      text(ctx, 'went quiet (months 25 to 36)', X + 22, base + 72, { size: 17, alpha: pa });
      text(ctx, 'kept using it', X + 344, base + 72, { size: 17, alpha: pa });
    }
  }
  // dots
  const toCause = causeStage ? easeInOutCubic(seg(t, 50.5, 54)) : 0;
  const clusterX = (c: number) => 330 + c * 252;
  const clusterY = 430;
  const counts = new Array(6).fill(0);
  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    const fall = easeOutCubic(seg(t, 24.5 + (i % 97) * 0.035 + d.bin * 0.06, 26.2 + (i % 97) * 0.035 + d.bin * 0.06));
    if (fall <= 0) continue;
    const above = d.x >= tx;
    let x = d.x, y = lerp(180, d.y, fall);
    let alpha = causeStage ? 1 : a;
    let col = d.pos ? C.ember : C.gold;
    if (causeStage) {
      if (!above) { alpha = 1 - seg(t, 50, 51.5); }
      else {
        const k = counts[d.cause]++;
        const ang = k * 2.39996, rr = Math.sqrt(k) * 7.2;
        const cxp = clusterX(d.cause) + Math.cos(ang) * rr, cyp = clusterY + Math.sin(ang) * rr;
        const st = easeInOutCubic(seg(t, 50.5 + h1(i) * 1.5, 53 + h1(i) * 1.5));
        x = lerp(x, cxp, st);
        y = lerp(y, cyp, st);
        if (st > 0.5) col = CAUSE_COLORS[d.cause];
        alpha *= 1 - seg(t, 61, 62.5);
      }
    }
    if (alpha <= 0.01) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    const ring = seg(t, 33, 34.5) * (causeStage ? 1 - toCause : 1);
    if (above && ring > 0) {
      ctx.globalAlpha = alpha * ring;
      ctx.strokeStyle = C.goldSoft; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // threshold line
  const tl = easeOutCubic(seg(t, 31, 33)) * (causeStage ? 1 - seg(t, 50, 51) : a);
  if (tl > 0) {
    const yTop = lerp(base, 320, tl);
    hairline(ctx, tx, base + 6, tx, yTop, hexA(C.goldSoft, 0.9), 2, [6, 5]);
    text(ctx, `threshold ${thr.toFixed(2)}`, tx + 10, yTop + 6, { size: 17, weight: 700, color: C.goldSoft, alpha: tl });
    text(ctx, 'chosen for F2: missing a quiet account costs more than a wasted visit', tx + 10, yTop + 30, { size: 15, color: C.mute, alpha: tl });
  }
  // tests
  if (a > 0) {
    const RX = 1210;
    text(ctx, 'ROC-AUC', RX, 300, { size: 18, font: 'mono', color: C.mute, alpha: a, tracking: 2 });
    text(ctx, countUp(r.auc, seg(t, 27, 30.5), 3), RX, 384, { size: 96, weight: 800, font: 'display', alpha: a });
    text(ctx, 'Five design tests', RX, 450, { size: 24, weight: 700, alpha: a });
    TESTS.forEach((te, k) => {
      const ta = seg(t, 32 + k * 0.9, 33 + k * 0.9);
      const y = 498 + k * 52;
      text(ctx, te.name, RX, y + 7, { size: 20, weight: 600, alpha: a * Math.max(0.35, ta) });
      text(ctx, te.rule, RX + 270, y + 7, { size: 17, font: 'mono', color: C.mute, alpha: a * Math.max(0.35, ta) });
      if (ta > 0) {
        const pass = te.pass(r);
        text(ctx, te.value(r), RX + 400, y + 7, { size: 19, font: 'mono', alpha: a * ta, align: 'right' });
        chip(ctx, RX + 420, y, pass ? 'PASS' : 'FAIL', { color: pass ? C.green : C.ember, icon: pass ? 'check' : 'cross', size: 16, alpha: a * easeOutBack(ta) });
      }
    });
    text(ctx, 'Computed on synthetic data. Shows how the five tests work, not a result.', RX, 790, { size: 15, color: C.mute, alpha: a, maxWidth: 560 });
    text(ctx, `Women ${pct(r.recallWomen, 1)} vs men ${pct(r.recallMen, 1)} of quiet accounts caught`, RX, 816, { size: 15, color: C.mute, alpha: a * seg(t, 35, 36), maxWidth: 560 });
  }
  // cause stage labels and reason codes
  if (causeStage) {
    const ca = seg(t, 52.5, 54) * (1 - seg(t, 61, 62.5));
    if (ca > 0) {
      text(ctx, 'Likely cause for each flagged account', 960, 230, { size: 32, weight: 800, font: 'display', align: 'center', alpha: ca });
      const byCause = data.live[0].explain.byCause;
      for (let c = 0; c < 6; c++) {
        icon(ctx, CAUSE_ICONS[c], clusterX(c), 548, 26, CAUSE_COLORS[c], ca);
        text(ctx, CAUSE_LABEL[CAUSES[c]], clusterX(c), 586, { size: 18, weight: 600, align: 'center', alpha: ca });
        text(ctx, fmt(byCause[c]), clusterX(c), 610, { size: 15, font: 'mono', color: C.mute, align: 'center', alpha: ca });
      }
      data.samples.forEach((s, k) => {
        const sa = seg(t, 55 + k * 1.1, 56.2 + k * 1.1) * (1 - seg(t, 61, 62.5));
        if (sa <= 0) return;
        const x = 250 + k * 480, y = 660;
        panel(ctx, x, y + (1 - easeOutCubic(sa)) * 20, 440, 200, { alpha: sa });
        text(ctx, s.id, x + 26, y + 40, { size: 18, font: 'mono', alpha: sa });
        chip(ctx, x + 414, y + 34, CAUSE_LABEL[CAUSES[s.cause]], { color: CAUSE_COLORS[s.cause], size: 15, align: 'right', alpha: sa });
        text(ctx, `risk ${s.risk.toFixed(2)} · top reasons`, x + 26, y + 74, { size: 15, color: C.mute, alpha: sa });
        const mx = Math.max(...s.reasons.map((q) => Math.abs(q.contrib)), 1e-6);
        s.reasons.forEach((q, j) => {
          const yy = y + 102 + j * 32;
          text(ctx, q.label, x + 26, yy + 5, { size: 15, alpha: sa, maxWidth: 250 });
          ctx.save(); ctx.globalAlpha = sa; ctx.fillStyle = q.contrib > 0 ? C.ember : C.teal;
          ctx.fillRect(x + 290, yy - 7, (Math.abs(q.contrib) / mx) * 120, 12); ctx.restore();
        });
      });
    }
  }
}

function tierScene(ctx: Ctx, t: number, data: Parameters<SceneFn>[0]['data']) {
  const a = seg(t, 38, 39.5) * (1 - seg(t, 49.2, 50.2));
  if (a <= 0) return;
  const X = 230, Y = 250, S = 520;
  text(ctx, 'Setu works on day one with Tier 1.', X, 200, { size: 34, weight: 800, font: 'display', alpha: a });
  text(ctx, 'Each tier sharpens it.', X + 610, 200, { size: 34, weight: 800, font: 'display', color: C.goldSoft, alpha: a * seg(t, 43, 44.5) });
  // ROC
  panel(ctx, X - 30, Y - 20, S + 90, S + 110, { alpha: a * 0.9 });
  hairline(ctx, X + 30, Y + S, X + 30 + S, Y + S, hexA(C.paper, 0.3 * a), 1.5);
  hairline(ctx, X + 30, Y + S, X + 30, Y, hexA(C.paper, 0.3 * a), 1.5);
  hairline(ctx, X + 30, Y + S, X + 30 + S, Y, hexA(C.paper, 0.15 * a), 1, [4, 6]);
  text(ctx, 'false alarm rate', X + 30 + S / 2, Y + S + 36, { size: 15, color: C.mute, align: 'center', alpha: a });
  ctx.save(); ctx.translate(X + 6, Y + S / 2); ctx.rotate(-Math.PI / 2); text(ctx, 'quiet accounts caught', 0, 0, { size: 15, color: C.mute, align: 'center', alpha: a }); ctx.restore();
  const cols = [C.teal, C.blue, C.goldSoft];
  data.tiers.forEach((r, k) => {
    const p = seg(t, 39 + k * 3, 41 + k * 3);
    if (p <= 0) return;
    const pts = r.roc.map(([fx, ty]) => [X + 30 + fx * S, Y + S - ty * S] as [number, number]);
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = cols[k]; ctx.lineWidth = 3; drawPath(ctx, pts, p); ctx.restore();
    text(ctx, `Tier ${k + 1}  AUC ${r.auc.toFixed(3)}`, X + 330, Y + S - 120 + k * 30, { size: 17, font: 'mono', color: cols[k], alpha: a * p });
  });
  // cause accuracy bars
  const BX = 1010, BY = 300;
  text(ctx, 'Cause accuracy', BX, BY - 30, { size: 26, weight: 700, alpha: a });
  text(ctx, 'quiet accounts the model has not seen · pass line 70%', BX, BY, { size: 16, color: C.mute, alpha: a });
  const labels = ['Tier 1 · bank’s own data', 'Tier 2 · + NPCI mapper check', 'Tier 3 · + PFMS scheme exits'];
  const BW = 620;
  data.tiers.forEach((r, k) => {
    const p = easeOutCubic(seg(t, 39.5 + k * 3, 41.5 + k * 3));
    const y = BY + 60 + k * 120;
    const on = p > 0;
    chip(ctx, BX, y, labels[k], { color: on ? cols[k] : C.mute, size: 17, alpha: a });
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(BX, y + 30, BW, 26);
    ctx.fillStyle = cols[k]; ctx.fillRect(BX, y + 30, BW * r.causeAcc * p, 26);
    ctx.restore();
    if (p > 0) text(ctx, pct(r.causeAcc * p, 1), BX + BW + 18, y + 51, { size: 22, weight: 700, font: 'mono', alpha: a });
  });
  const px = BX + BW * 0.7;
  hairline(ctx, px, BY + 76, px, BY + 60 + 2 * 120 + 70, hexA(C.paper, 0.5 * a), 1.5, [5, 5]);
  text(ctx, '70%', px, BY + 50 + 3 * 120 + 30, { size: 15, font: 'mono', color: C.mute, align: 'center', alpha: a });
  text(ctx, 'Tier 2 tells "payments moved" apart from "scheme ended". Tier 1 cannot.', BX, 760, { size: 18, color: C.paper, alpha: a * seg(t, 44, 45.5), maxWidth: 720 });
  text(ctx, 'Risk AUC barely moves: the bank’s own data already ranks risk well.', BX, 790, { size: 16, color: C.mute, alpha: a * seg(t, 46, 47.5), maxWidth: 720 });
}

function privacyScene(ctx: Ctx, t: number, data: Parameters<SceneFn>[0]['data']) {
  const a = seg(t, 62, 63.5);
  if (a <= 0) return;
  const WALL = 1080;
  const P = data.live[0].privacy;
  text(ctx, 'The privacy gate', 220, 220, { size: 34, weight: 800, font: 'display', alpha: a });
  text(ctx, 'inside the bank', 220, 256, { size: 19, color: C.teal, alpha: a, font: 'mono' });
  text(ctx, 'state hub', WALL + 80, 256, { size: 19, color: C.goldSoft, alpha: a, font: 'mono' });
  // the wall
  const wp = 0.75 + 0.25 * Math.sin(t * 3);
  ctx.save();
  ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(WALL - 30, 0, WALL + 30, 0);
  g.addColorStop(0, 'rgba(53,208,186,0)'); g.addColorStop(0.5, `rgba(53,208,186,${0.35 * wp})`); g.addColorStop(1, 'rgba(53,208,186,0)');
  ctx.fillStyle = g; ctx.fillRect(WALL - 30, 180, 60, 700);
  ctx.fillStyle = C.teal; ctx.fillRect(WALL - 1.5, 180, 3, 700);
  ctx.restore();
  ctx.save(); ctx.translate(WALL - 18, 530); ctx.rotate(-Math.PI / 2); text(ctx, 'BANK BOUNDARY', 0, 0, { size: 16, font: 'mono', color: C.teal, align: 'center', tracking: 6, alpha: a }); ctx.restore();
  icon(ctx, 'shield', WALL, 160, 34, C.teal, a);
  // records compress into coded flags
  const FIELDS = ['Name ••••• Devi', 'A/c ••••8231', 'Aadhaar ••••', 'Phone ••••', '₹16,815', '24 months of txns'];
  for (let k = 0; k < 5; k++) {
    const t0 = 63.5 + k * 1.6;
    const y = 320 + k * 92;
    const ra = seg(t, t0, t0 + 0.6);
    if (ra <= 0) continue;
    const comp = easeInOutCubic(seg(t, t0 + 1.2, t0 + 2.4));
    const fly = easeInOutCubic(seg(t, t0 + 2.6, t0 + 4.6));
    // full record
    const w = lerp(760, 300, comp);
    const x = lerp(220, 560, comp) + fly * (WALL + 120 - 560) ;
    if (fly < 1) {
      ctx.save(); ctx.globalAlpha = ra;
      roundRect(ctx, x, y, w, 64, 14);
      ctx.fillStyle = comp > 0.5 ? 'rgba(246,185,74,0.12)' : 'rgba(255,255,255,0.05)';
      ctx.fill(); ctx.strokeStyle = comp > 0.5 ? hexA(C.gold, 0.6) : 'rgba(255,255,255,0.15)'; ctx.stroke();
      ctx.restore();
    }
    // fields that stay behind fall away
    FIELDS.forEach((f, j) => {
      const fx0 = 240 + j * 122;
      const drop = easeInCubic(seg(t, t0 + 0.9 + j * 0.08, t0 + 2.4 + j * 0.08));
      const fa = ra * (1 - drop);
      if (fa <= 0.01) return;
      ctx.save();
      ctx.translate(fx0 + 50, y + 38 + drop * 260);
      ctx.rotate(drop * (h1(j + k * 9) - 0.5) * 1.2);
      text(ctx, f, 0, 0, { size: 15, font: 'mono', color: C.paper, alpha: fa, align: 'center' });
      ctx.restore();
    });
    // the coded flag
    const fl = P.sample[k % P.sample.length];
    if (comp > 0.4) {
      const ca = seg(comp, 0.4, 0.9) * (fly >= 1 ? 1 : 1);
      const fxp = x + 18;
      text(ctx, `${fl.codedId} · ${fl.villageCode} · ${fl.cause} · ${fl.riskBand}`, fxp, y + 40, { size: 16, font: 'mono', color: C.goldSoft, alpha: ca * (fly >= 1 ? 0 : 1) });
    }
    if (fly > 0.97) {
      const sx = WALL + 90, sy = 300 + k * 64;
      chip(ctx, sx, sy, `${fl.codedId} · ${fl.villageCode} · ${fl.cause} · ${fl.riskBand}`, { color: C.gold, size: 16, mono: true, alpha: seg(fly, 0.97, 1) });
    }
    if (fly > 0 && fly < 1) glow(ctx, x + w / 2, y + 32, 60, C.gold, Math.sin(fly * Math.PI) * 0.6);
  }
  // stream of many flags through the wall
  const sa = seg(t, 70, 71);
  if (sa > 0) {
    for (let k = 0; k < 90; k++) {
      const ph = h1(k * 3);
      const u = (t * 0.22 + ph) % 1;
      const x = lerp(820, 1820, u);
      const y = 640 + h1(k * 3 + 1) * 200;
      const alpha = sa * Math.sin(u * Math.PI) * (x > WALL ? 1 : 0.6);
      ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = x > WALL ? C.gold : 'rgba(255,255,255,0.4)';
      roundRect(ctx, x, y, 26, 9, 4); ctx.fill(); ctx.restore();
    }
    text(ctx, `${fmt(P.releasedCount)} coded flags released`, WALL + 90, 900, { size: 22, weight: 700, color: C.goldSoft, alpha: sa });
    text(ctx, 'coded ID (salted, rotates monthly) · village code · cause · risk band', WALL + 90, 928, { size: 15, color: C.mute, alpha: sa });
  }
  // suppressed cells
  const sp = seg(t, 72, 74);
  if (sp > 0) {
    const n = P.suppressedCells;
    for (let k = 0; k < n; k++) {
      const x = 230 + (k % 13) * 30, y = 810 + Math.floor(k / 13) * 30;
      ctx.save();
      ctx.globalAlpha = sp;
      ctx.strokeStyle = 'rgba(244,239,230,0.45)';
      ctx.strokeRect(x, y, 22, 22);
      ctx.beginPath(); ctx.rect(x, y, 22, 22); ctx.clip();
      for (let d = -22; d < 22; d += 5) { ctx.beginPath(); ctx.moveTo(x + d, y + 22); ctx.lineTo(x + d + 22, y); ctx.stroke(); }
      ctx.restore();
    }
    text(ctx, `${n} village × cause cells under k = 10 · ${fmt(P.suppressedAccounts)} accounts held back`, 640, 830, { size: 18, weight: 600, alpha: sp });
    text(ctx, 'They never leave the bank. The bank’s own agents still reach them.', 640, 858, { size: 16, color: C.mute, alpha: sp });
  }
}

export const cycle: SceneFn = ({ ctx, t, data }) => {
  fillBg(ctx);
  stepper(ctx, t);
  extractScene(ctx, t, data);
  featureScene(ctx, t, data);
  if (t >= 24 && t < 38.6) scoreScene(ctx, t, data, false);
  if (t >= 38 && t < 50.3) tierScene(ctx, t, data);
  if (t >= 50 && t < 62.6) scoreScene(ctx, t, data, true);
  if (t >= 62) privacyScene(ctx, t, data);
  void inOut; void kineticText; void source;
};
