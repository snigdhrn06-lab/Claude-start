// Renders one frame of a cut at time t. Pure: same inputs, same pixels.
import { atmosphere, FX, VW, VH, makeCanvas } from './render';
import { Cut, locate } from './film';
import { CHAPTERS } from './script';
import { SCENES } from './scenes';
import type { SceneCache } from './scenes/types';
import type { JudgeData } from '../sim/world';
import { clamp, easeOutCubic, seg } from './easing';
import { C, FONT } from './palette';
import { roundRect, text, wrap } from './kit';

export interface FrameOpts { captions: boolean; captionLift: number; grain: boolean }

export class FilmRenderer {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  ctx: CanvasRenderingContext2D;
  fx: FX;
  layer: HTMLCanvasElement | OffscreenCanvas | null = null;
  lctx: CanvasRenderingContext2D | null = null;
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
  }
  private ensureLayer() {
    if (!this.layer) {
      this.layer = makeCanvas(this.w, this.h);
      this.lctx = this.layer.getContext('2d') as CanvasRenderingContext2D;
    }
  }
  private scene(ctx: CanvasRenderingContext2D, chapter: number, t: number, data: JudgeData, cache: SceneCache) {
    ctx.save();
    ctx.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    ctx.beginPath();
    ctx.rect(0, 0, VW, VH);
    ctx.clip();
    SCENES[chapter]({ ctx, fx: this.fx, t, dur: CHAPTERS[chapter].duration, data, cache });
    ctx.restore();
  }
  render(cut: Cut, t: number, data: JudgeData, cache: SceneCache, o: FrameOpts) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.w, this.h);
    const L = locate(cut, t);
    const XF = 0.4;
    if (L.index > 0 && L.local < XF) {
      // crossfade from the previous segment's last frame, with a slight scale
      const prev = cut.segments[L.index - 1];
      this.scene(ctx, prev.chapter, prev.to - 1e-3, data, cache);
      this.ensureLayer();
      const lc = this.lctx!;
      lc.setTransform(1, 0, 0, 1, 0, 0);
      lc.fillStyle = '#000';
      lc.fillRect(0, 0, this.w, this.h);
      this.scene(lc, L.seg.chapter, L.scene, data, cache);
      const f = easeOutCubic(L.local / XF);
      const sc = 1.02 - 0.02 * f;
      ctx.save();
      ctx.globalAlpha = f;
      ctx.translate(this.w / 2, this.h / 2);
      ctx.scale(sc, sc);
      ctx.drawImage(this.layer as CanvasImageSource, -this.w / 2, -this.h / 2);
      ctx.restore();
    } else {
      this.scene(ctx, L.seg.chapter, L.scene, data, cache);
    }
    ctx.save();
    ctx.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    if (o.grain) atmosphere(ctx, t);
    // chapter title card
    if (cut.titleCards) {
      const tc = Math.min(seg(L.local, 0.1, 0.45), 1 - seg(L.local, 1.25, 1.65));
      if (tc > 0) {
        ctx.save();
        ctx.globalAlpha = tc * 0.62;
        const g = ctx.createLinearGradient(0, 340, 0, 740);
        g.addColorStop(0, 'rgba(4,6,13,0)');
        g.addColorStop(0.5, 'rgba(4,6,13,1)');
        g.addColorStop(1, 'rgba(4,6,13,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 340, VW, 400);
        ctx.restore();
        const rise = (1 - easeOutCubic(seg(L.local, 0.1, 0.7))) * 18;
        text(ctx, L.seg.num, VW / 2, 488 + rise, { size: 26, font: 'mono', color: C.gold, align: 'center', alpha: tc, tracking: 6 });
        text(ctx, L.seg.title, VW / 2, 580 + rise, { size: 72, weight: 800, font: 'display', align: 'center', alpha: tc });
      }
    }
    if (o.captions) drawCaption(ctx, L.seg.chapter, L.scene, o.captionLift);
    ctx.restore();
    return L;
  }
}

export function drawCaption(ctx: CanvasRenderingContext2D, chapter: number, st: number, lift: number) {
  const cue = CHAPTERS[chapter].cues.find((c) => st >= c.from && st <= c.to);
  if (!cue) return;
  const a = clamp(Math.min((st - cue.from) / 0.3, (cue.to - st) / 0.3));
  if (a <= 0) return;
  const size = 30;
  const lines = wrap(ctx, cue.text, 1320, size, 500);
  ctx.save();
  ctx.font = `500 ${size}px ${FONT.body}`;
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 56;
  const lh = 42;
  const h = lines.length * lh + 26;
  const y = 1028 - lift - h;
  ctx.globalAlpha = a;
  roundRect(ctx, VW / 2 - w / 2, y, w, h, 18);
  ctx.fillStyle = 'rgba(4,6,13,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.stroke();
  lines.forEach((l, k) => text(ctx, l, VW / 2, y + 13 + lh * (k + 1) - 12, { size, weight: 500, align: 'center', color: C.paper }));
  ctx.restore();
}
