// The Judge Mode renderer. Scenes draw in a virtual 1920×1080 space.
// Points of light go into an additive particle buffer (one pixel per point at half
// resolution, upscaled with smoothing) plus a cheap bloom (a tiny downsample drawn back
// additively). Everything is a pure function of the time passed in.
import { h1 } from './easing';

export const VW = 1920;
export const VH = 1080;

export class FX {
  buf: ImageData;
  data: Uint8ClampedArray;
  bw: number;
  bh: number;
  sx: number; // virtual → buffer
  canvas: HTMLCanvasElement | OffscreenCanvas;
  cctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  bloom: HTMLCanvasElement | OffscreenCanvas;
  bctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  dirty = false;
  constructor(bw: number, bh: number) {
    this.bw = Math.max(16, Math.round(bw));
    this.bh = Math.max(9, Math.round(bh));
    this.sx = this.bw / VW;
    this.canvas = makeCanvas(this.bw, this.bh);
    this.cctx = this.canvas.getContext('2d') as CanvasRenderingContext2D;
    this.buf = this.cctx.createImageData(this.bw, this.bh);
    this.data = this.buf.data;
    this.bloom = makeCanvas(Math.max(8, Math.round(this.bw / 4)), Math.max(5, Math.round(this.bh / 4)));
    this.bctx = this.bloom.getContext('2d') as CanvasRenderingContext2D;
  }
  clear() {
    if (this.dirty) this.data.fill(0);
    this.dirty = false;
  }
  /** Additive point at virtual (x, y). intensity 0..1+. size 1 = one buffer pixel, 2 = soft 3×3 splat. */
  pt(x: number, y: number, r: number, g: number, b: number, a: number, size = 1) {
    const fx = x * this.sx, fy = y * this.sx;
    const ix = fx | 0, iy = fy | 0;
    if (ix < 1 || iy < 1 || ix >= this.bw - 1 || iy >= this.bh - 1) return;
    this.dirty = true;
    const d = this.data;
    const w = this.bw;
    if (size <= 1) {
      const k = (iy * w + ix) << 2;
      d[k] += r * a; d[k + 1] += g * a; d[k + 2] += b * a; d[k + 3] = 255;
      return;
    }
    const a2 = a * 0.35;
    for (let yy = -1; yy <= 1; yy++)
      for (let xx = -1; xx <= 1; xx++) {
        const k = ((iy + yy) * w + ix + xx) << 2;
        const f = xx === 0 && yy === 0 ? a : a2;
        d[k] += r * f; d[k + 1] += g * f; d[k + 2] += b * f; d[k + 3] = 255;
      }
  }
  /** Composite onto the main context (which is set to virtual coordinates). */
  flush(ctx: CanvasRenderingContext2D, bloom = 0.9) {
    if (!this.dirty) return;
    this.cctx.putImageData(this.buf, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.canvas as CanvasImageSource, 0, 0, VW, VH);
    if (bloom > 0) {
      this.bctx.clearRect(0, 0, this.bloom.width, this.bloom.height);
      this.bctx.imageSmoothingEnabled = true;
      this.bctx.drawImage(this.canvas as CanvasImageSource, 0, 0, this.bloom.width, this.bloom.height);
      ctx.globalAlpha = bloom;
      ctx.drawImage(this.bloom as CanvasImageSource, 0, 0, VW, VH);
      ctx.globalAlpha = bloom * 0.6;
      ctx.drawImage(this.bloom as CanvasImageSource, -12, -8, VW + 24, VH + 16);
    }
    ctx.restore();
    this.clear();
  }
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

let grainTiles: (HTMLCanvasElement | OffscreenCanvas)[] | null = null;
function grain() {
  if (grainTiles) return grainTiles;
  grainTiles = [];
  for (let k = 0; k < 6; k++) {
    const c = makeCanvas(256, 256);
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const img = g.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) {
      const v = (h1(i * 13 + k * 99991) * 255) | 0;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    grainTiles.push(c);
  }
  return grainTiles;
}

/** Film grain (5%) and vignette. Grain frame is chosen from t, so it is deterministic. */
export function atmosphere(ctx: CanvasRenderingContext2D, t: number, strength = 1) {
  const tiles = grain();
  const tile = tiles[Math.floor(t * 24) % tiles.length];
  ctx.save();
  ctx.globalAlpha = 0.05 * strength;
  ctx.globalCompositeOperation = 'overlay';
  const pat = ctx.createPattern(tile as CanvasImageSource, 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, VW, VH);
  }
  ctx.restore();
  ctx.save();
  const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 1.05);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${0.62 * strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);
  ctx.restore();
}
