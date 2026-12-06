// Renders one frame of a cut at time t. Pure: same inputs, same pixels.
// Pipeline: scene (with camera shake and impact punch) → whip transition → colour grade
// and light leak → chromatic split and glitch slices on beats → flash and anamorphic
// streak → letterbox with build progress → HUD → grain and vignette → title stinger → captions.
import { atmosphere, FX, VW, VH, makeCanvas } from './render';
import { Cut, locate } from './film';
import { CHAPTERS, Grade } from './script';
import { SCENES } from './scenes';
import type { SceneCache } from './scenes/types';
import type { JudgeData } from '../sim/world';
import { clamp, easeInCubic, easeOutCubic, easeOutExpo, h1, seg } from './easing';
import { C, FONT, hexA } from './palette';
import { roundRect, text, wrap } from './kit';

export interface FrameOpts { captions: boolean; captionLift: number; grain: boolean; amb?: number; post?: boolean }

const WHIP_OUT = 0.2; // previous board rushes away
const WHIP_IN = 0.75; // new chapter settles

interface Env { flash: number; chroma: number; glitch: number; shake: number; punch: number; streak: number }

/** Sum the chapter's beats into post-effect strengths at scene time st. */
export function envelope(chapter: number, st: number): Env {
  const e: Env = { flash: 0, chroma: 0, glitch: 0, shake: 0, punch: 0, streak: 0 };
  for (const b of CHAPTERS[chapter].beats) {
    const dt = st - b.t;
    if (dt < 0 || dt > 1.6) continue;
    const p = b.power ?? 0.6;
    if (b.kind === 'hit') {
      e.punch += p * 0.022 * Math.exp(-dt * 7);
      e.chroma += p * 9 * Math.exp(-dt * 7);
      e.flash += p * 0.12 * Math.exp(-dt * 11);
      e.streak += p * Math.exp(-dt * 4);
    } else if (b.kind === 'flash') {
      e.flash += p * 0.5 * Math.exp(-dt * 6);
      e.streak += p * 0.7 * Math.exp(-dt * 3);
    } else if (b.kind === 'glitch') {
      if (dt < 0.32) e.glitch = Math.max(e.glitch, p * (1 - dt / 0.32));
      e.chroma += p * 12 * Math.exp(-dt * 9);
    } else if (b.kind === 'shake') {
      e.shake += p * 16 * Math.exp(-dt * 4.5);
    }
  }
  return e;
}

export class FilmRenderer {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  ctx: CanvasRenderingContext2D;
  fx: FX;
  layer: HTMLCanvasElement | OffscreenCanvas | null = null;
  lctx: CanvasRenderingContext2D | null = null;
  chan: HTMLCanvasElement | OffscreenCanvas | null = null;
  cctx: CanvasRenderingContext2D | null = null;
  w = 0;
  h = 0;
  scale = 1;
  ox = 0;
  oy = 0;
  constructor(canvas: HTMLCanvasElement | OffscreenCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
    this.fx = new FX(960, 540);
    this.resize(canvas.width, canvas.height);
  }
  resize(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.scale = Math.min(w / VW, h / VH);
    this.ox = (w - VW * this.scale) / 2;
    this.oy = (h - VH * this.scale) / 2;
    // particle buffer at half the on-screen resolution
    this.fx = new FX((VW * this.scale) / 2, (VH * this.scale) / 2);
    this.layer = null;
    this.chan = null;
  }
  private ensureLayer() {
    if (!this.layer) {
      this.layer = makeCanvas(this.w, this.h);
      this.lctx = this.layer.getContext('2d') as CanvasRenderingContext2D;
    }
    return this.lctx!;
  }
  private ensureChan() {
    if (!this.chan) {
      this.chan = makeCanvas(this.w, this.h);
      this.cctx = this.chan.getContext('2d') as CanvasRenderingContext2D;
    }
    return this.cctx!;
  }
  /** Copy the main canvas into the layer. */
  private snapshot() {
    const lc = this.ensureLayer();
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.globalCompositeOperation = 'copy';
    lc.drawImage(this.canvas as CanvasImageSource, 0, 0);
    lc.globalCompositeOperation = 'source-over';
  }
  private scene(ctx: CanvasRenderingContext2D, chapter: number, t: number, data: JudgeData, cache: SceneCache, amb: number, cam: { dx: number; dy: number; k: number }) {
    ctx.save();
    ctx.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    ctx.beginPath();
    ctx.rect(0, 0, VW, VH);
    ctx.clip();
    if (cam.k !== 1 || cam.dx || cam.dy) {
      ctx.translate(VW / 2 + cam.dx, VH / 2 + cam.dy);
      ctx.scale(cam.k, cam.k);
      ctx.translate(-VW / 2, -VH / 2);
    }
    const ch = CHAPTERS[chapter];
    SCENES[chapter]({ ctx, fx: this.fx, t, dur: ch.build, build: ch.build, amb, data, cache });
    ctx.restore();
  }

  render(cut: Cut, t: number, data: JudgeData, cache: SceneCache, o: FrameOpts) {
    const ctx = this.ctx;
    const amb = o.amb ?? 0;
    const post = o.post ?? true;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.w, this.h);
    const L = locate(cut, t);
    const chapter = L.seg.chapter;
    const def = CHAPTERS[chapter];
    const st = L.scene;
    const e = post ? envelope(chapter, st) : { flash: 0, chroma: 0, glitch: 0, shake: 0, punch: 0, streak: 0 };
    const sk = e.shake;
    const cam = { dx: sk ? Math.sin(st * 73.1) * sk + Math.sin(st * 41.7) * sk * 0.5 : 0, dy: sk ? Math.cos(st * 67.3) * sk * 0.7 : 0, k: 1 + e.punch };

    // ---- whip transition between chapters
    const wl = L.local;
    const whip = post && L.index > 0 && wl < WHIP_IN;
    if (whip && wl < WHIP_OUT) {
      const prev = cut.segments[L.index - 1];
      const p = easeInCubic(wl / WHIP_OUT);
      this.scene(ctx, prev.chapter, prev.to - 1e-3, data, cache, amb, { dx: -p * 260, dy: 0, k: 1 + p * 0.14 });
      // motion streaks of the outgoing frame
      this.snapshot();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 1; k <= 3; k++) {
        ctx.globalAlpha = 0.16 * p;
        ctx.drawImage(this.layer as CanvasImageSource, -k * 46 * p * this.scale, 0);
      }
      ctx.restore();
      e.flash += p * 0.55;
      e.chroma += p * 18;
    } else {
      let k = cam.k, dx = cam.dx;
      if (whip) {
        const p = easeOutExpo(seg(wl, WHIP_OUT, WHIP_IN));
        k *= 1.07 - 0.07 * p;
        dx += (1 - p) * 220;
        e.chroma += (1 - p) * 16;
        e.flash += (1 - seg(wl, WHIP_OUT, WHIP_OUT + 0.25)) * 0.5;
        if (wl < WHIP_OUT + 0.18) e.glitch = Math.max(e.glitch, 0.8);
      }
      this.scene(ctx, chapter, st, data, cache, amb, { dx, dy: cam.dy, k });
    }

    ctx.save();
    ctx.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    if (post) this.grade(ctx, def.grade, amb + st * 0.15);
    ctx.restore();

    if (post && e.chroma > 0.6) this.chroma(Math.min(26, e.chroma));
    if (post && e.glitch > 0.02) this.glitch(e.glitch, Math.floor(st * 30));

    ctx.save();
    ctx.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    // settle pulse when the board completes (the hold)
    const settle = post ? Math.exp(-Math.max(0, st - def.build) * 5) * (st >= def.build ? 1 : 0) : 0;
    if (e.flash > 0.004 || settle > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,248,235,${clamp(e.flash) * 0.6})`;
      ctx.fillRect(0, 0, VW, VH);
      if (settle > 0.01) {
        const g = ctx.createRadialGradient(VW / 2, VH / 2, 0, VW / 2, VH / 2, VW * 0.7);
        g.addColorStop(0, hexA(C.gold, 0.1 * settle));
        g.addColorStop(1, hexA(C.gold, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VW, VH);
      }
      ctx.restore();
    }
    if (post && e.streak > 0.02) streak(ctx, VH * 0.5, clamp(e.streak), def.grade.leak);
    if (o.grain) atmosphere(ctx, t);
    if (post) this.letterbox(ctx, cut, L, st, amb);
    // chapter stinger: number and title slam in, then hand over to the scene's own header
    if (cut.titleCards) stinger(ctx, L.seg.num, L.seg.title, L.local);
    if (o.captions) drawCaption(ctx, chapter, st, o.captionLift);
    ctx.restore();
    return L;
  }

  /** Teal/orange style grade: soft-light tint by luminance zone, then a drifting light leak. */
  private grade(ctx: CanvasRenderingContext2D, g: Grade, ph: number) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    const lg = ctx.createLinearGradient(0, VH, VW, 0);
    lg.addColorStop(0, hexA(g.shadow, 0.9 * g.amount));
    lg.addColorStop(0.55, 'rgba(128,128,128,0)');
    lg.addColorStop(1, hexA(g.high, 0.5 * g.amount));
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, VW, VH);
    // light leak drifting along the top edge
    ctx.globalCompositeOperation = 'screen';
    const lx = VW * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(ph * 0.35)));
    const rg = ctx.createRadialGradient(lx, -80, 0, lx, -80, 820);
    rg.addColorStop(0, hexA(g.leak, 0.16 * g.amount));
    rg.addColorStop(0.5, hexA(g.leak, 0.05 * g.amount));
    rg.addColorStop(1, hexA(g.leak, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VW, VH);
    const lx2 = VW * (0.8 - 0.5 * (0.5 + 0.5 * Math.sin(ph * 0.23 + 2)));
    const rg2 = ctx.createRadialGradient(lx2, VH + 120, 0, lx2, VH + 120, 700);
    rg2.addColorStop(0, hexA(g.high, 0.08 * g.amount));
    rg2.addColorStop(1, hexA(g.high, 0));
    ctx.fillStyle = rg2;
    ctx.fillRect(0, 0, VW, VH);
    ctx.restore();
  }

  /** Chromatic split: red left, blue right, by d virtual pixels. */
  private chroma(d: number) {
    const ctx = this.ctx;
    this.snapshot();
    const cc = this.ensureChan();
    const px = d * this.scale;
    const pass = (col: string, dx: number, first: boolean) => {
      cc.setTransform(1, 0, 0, 1, 0, 0);
      cc.globalCompositeOperation = 'copy';
      cc.drawImage(this.layer as CanvasImageSource, 0, 0);
      cc.globalCompositeOperation = 'multiply';
      cc.fillStyle = col;
      cc.fillRect(0, 0, this.w, this.h);
      cc.globalCompositeOperation = 'source-over';
      ctx.globalCompositeOperation = first ? 'source-over' : 'lighter';
      ctx.drawImage(this.chan as CanvasImageSource, dx, 0);
    };
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.w, this.h);
    pass('#ff0000', -px, false);
    pass('#00ff00', 0, false);
    pass('#0000ff', px, false);
    ctx.restore();
  }

  /** Horizontal slice displacement plus a few hard colour blocks. Deterministic per frame index. */
  private glitch(p: number, fi: number) {
    const ctx = this.ctx;
    this.snapshot();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const n = 5 + Math.floor(p * 9);
    for (let k = 0; k < n; k++) {
      const y = h1(fi * 31 + k) * this.h;
      const hh = (4 + h1(fi * 37 + k) * 46) * this.scale;
      const dx = (h1(fi * 41 + k) - 0.5) * 120 * p * this.scale;
      ctx.drawImage(this.layer as CanvasImageSource, 0, y, this.w, hh, dx, y, this.w, hh);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      if (h1(fi * 53 + k) > p) continue;
      const y = h1(fi * 59 + k) * this.h, x = h1(fi * 61 + k) * this.w;
      ctx.fillStyle = k % 2 ? 'rgba(53,208,186,0.35)' : 'rgba(239,83,80,0.35)';
      ctx.fillRect(x, y, (60 + h1(fi * 67 + k) * 320) * this.scale, (2 + h1(fi * 71 + k) * 6) * this.scale);
    }
    ctx.restore();
  }

  /** Letterbox bars during the build; they open at the hold. A gold line counts down to the hold. */
  private letterbox(ctx: CanvasRenderingContext2D, cut: Cut, L: ReturnType<typeof locate>, st: number, amb: number) {
    const def = CHAPTERS[L.seg.chapter];
    const open = cut.autoHold ? easeOutCubic(seg(st, def.build - 0.6, def.build)) : 0;
    const bh = 58 * (1 - open);
    if (bh > 0.5) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, VW, bh);
      ctx.fillRect(0, VH - bh, VW, bh);
      // build progress, running toward the hold
      const p = clamp(st / def.build);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, bh - 2, VW, 2);
      ctx.fillStyle = C.gold;
      ctx.fillRect(0, bh - 2, VW * p, 2);
      const hx = VW * p;
      const g = ctx.createRadialGradient(hx, bh - 1, 0, hx, bh - 1, 40);
      g.addColorStop(0, hexA(C.gold, 0.7));
      g.addColorStop(1, hexA(C.gold, 0));
      ctx.fillStyle = g;
      ctx.fillRect(hx - 40, bh - 30, 80, 40);
      // HUD in the bars
      const a = Math.min(1, bh / 40);
      text(ctx, `${L.seg.num} / 10`, 110, bh - 20, { size: 18, font: 'mono', color: C.gold, alpha: a * 0.9, tracking: 3 });
      text(ctx, def.kicker, 230, bh - 20, { size: 18, font: 'mono', color: C.mute, alpha: a * 0.9, tracking: 3 });
      text(ctx, `DECK SLIDE ${def.slide}`, VW / 2, bh - 20, { size: 18, font: 'mono', color: C.mute, alpha: a * 0.8, tracking: 3, align: 'center' });
    }
    // corner brackets frame the board once it opens
    const ba = open * (0.55 + 0.1 * Math.sin(amb * 2));
    if (ba > 0.01) {
      ctx.save();
      ctx.strokeStyle = hexA(C.gold, 0.5 * ba);
      ctx.lineWidth = 2;
      const m = 26, s = 34;
      for (const [x, y, sx, sy] of [[m, m, 1, 1], [VW - m, m, -1, 1], [m, VH - m, 1, -1], [VW - m, VH - m, -1, -1]] as const) {
        ctx.beginPath();
        ctx.moveTo(x, y + sy * s);
        ctx.lineTo(x, y);
        ctx.lineTo(x + sx * s, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

/** Anamorphic lens streak: a thin horizontal flare across the frame. */
export function streak(ctx: CanvasRenderingContext2D, y: number, a: number, color: string) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, 0, VW, 0);
  g.addColorStop(0, hexA(color, 0));
  g.addColorStop(0.5, hexA(color, 0.5 * a));
  g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, y - 1.5, VW, 3);
  ctx.globalAlpha = 0.35 * a;
  ctx.fillRect(0, y - 14, VW, 28);
  ctx.restore();
}

function stinger(ctx: CanvasRenderingContext2D, num: string, title: string, local: number) {
  const a = Math.min(seg(local, 0.18, 0.3), 1 - seg(local, 0.85, 1.05));
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a * 0.7;
  const g = ctx.createLinearGradient(0, 380, 0, 700);
  g.addColorStop(0, 'rgba(4,6,13,0)');
  g.addColorStop(0.5, 'rgba(4,6,13,1)');
  g.addColorStop(1, 'rgba(4,6,13,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 380, VW, 320);
  ctx.restore();
  const p = easeOutExpo(seg(local, 0.18, 0.6));
  const sp = 1.25 - 0.25 * p; // slam: starts large, snaps to size
  ctx.save();
  ctx.translate(VW / 2, 560);
  ctx.scale(sp, sp);
  text(ctx, num, 0, -64, { size: 26, font: 'mono', color: C.gold, align: 'center', alpha: a, tracking: 10 });
  text(ctx, title, 0, 20, { size: 84, weight: 800, font: 'display', align: 'center', alpha: a, shadow: 'rgba(246,185,74,0.35)' });
  ctx.restore();
  // a wipe line under the title
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = C.gold;
  const w = 520 * p;
  ctx.fillRect(VW / 2 - w / 2, 616, w, 3);
  ctx.restore();
}

export function drawCaption(ctx: CanvasRenderingContext2D, chapter: number, st: number, lift: number) {
  const cue = CHAPTERS[chapter].cues.find((c) => st >= c.from && st <= c.to);
  if (!cue) return;
  const a = clamp(Math.min((st - cue.from) / 0.2, (cue.to - st) / 0.2));
  if (a <= 0) return;
  const size = 28;
  const lines = wrap(ctx, cue.text, 1400, size, 500);
  ctx.save();
  ctx.font = `500 ${size}px ${FONT.body}`;
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 48;
  const lh = 38;
  const h = lines.length * lh + 18;
  const y = 1010 - Math.max(0, lift - 40) - h;
  ctx.globalAlpha = a;
  roundRect(ctx, VW / 2 - w / 2, y, w, h, 14);
  ctx.fillStyle = 'rgba(4,6,13,0.8)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.stroke();
  lines.forEach((l, k) => text(ctx, l, VW / 2, y + 9 + lh * (k + 1) - 10, { size, weight: 500, align: 'center', color: C.paper }));
  ctx.restore();
}
