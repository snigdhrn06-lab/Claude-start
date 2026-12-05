import type { JudgeData } from '../../sim/world';
import { h1 } from '../easing';
import { FONT } from '../palette';
import { makeCanvas, VW, VH } from '../render';
import type { SceneCache } from './types';

/** Sample target points from "59.7 crore" drawn on an offscreen canvas. */
function textPoints(): { pts: Float32Array; count: number } {
  const W = 960, H = 540;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.font = `800 190px ${FONT.display}`;
  g.fillText('59.7', W / 2 - 4, 300);
  g.font = `700 70px ${FONT.display}`;
  (g as any).letterSpacing = '18px';
  g.fillText('CRORE', W / 2 + 9, 392);
  const img = g.getImageData(0, 0, W, H).data;
  const list: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) if (img[(y * W + x) * 4 + 3] > 120) list.push((x / W) * VW, (y / H) * VH - 150);
  return { pts: Float32Array.from(list), count: list.length / 2 };
}

export function buildCache(data: JudgeData): SceneCache {
  const { pts, count } = textPoints();
  const n = data.n;
  const phase = new Float32Array(n);
  for (let i = 0; i < n; i++) phase[i] = h1(i + 11);
  const quiet: number[] = [];
  for (let i = 0; i < n; i++) if (data.lightSetu[i * 42 + 23] >= 1) quiet.push(i);
  const sv = new Uint8Array(n);
  const s = data.sunita.i;
  const dx = data.ax[s], dy = data.ay[s];
  for (let i = 0; i < n; i++) if (Math.hypot(data.ax[i] - dx, data.ay[i] - dy) < 30) sv[i] = 1;
  // bridge arc across the district for the final shot
  const bridge: [number, number][] = [];
  for (let k = 0; k <= 80; k++) {
    const u = k / 80;
    bridge.push([260 + u * 1400, 770 - Math.sin(u * Math.PI) * 420]);
  }
  return { textPts: pts, textCount: count, phase, quietIdx: Int32Array.from(quiet), sunitaVillageMask: sv, bridgePts: bridge };
}
