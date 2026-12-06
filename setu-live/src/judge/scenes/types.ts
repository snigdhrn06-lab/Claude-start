import type { JudgeData } from '../../sim/world';
import type { FX } from '../render';

export interface SceneCache {
  textPts: Float32Array; // target points for "59.7 crore" (virtual coords)
  textCount: number;
  phase: Float32Array; // per-account stable random 0..1
  quietIdx: Int32Array; // accounts quiet at month 24 (light state ≥ 1)
  sunitaVillageMask: Uint8Array;
  bridgePts: [number, number][];
}

export interface SceneCtx {
  ctx: CanvasRenderingContext2D;
  fx: FX;
  t: number; // scene seconds (nominal timeline)
  dur: number; // nominal duration (equals build)
  build: number; // scene time at which the board is complete (the hold)
  amb: number; // ambient clock in seconds: keeps the finished board alive while held
  data: JudgeData;
  cache: SceneCache;
  thumb?: boolean;
}

export type SceneFn = (s: SceneCtx) => void;
