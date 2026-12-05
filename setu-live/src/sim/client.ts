// Talks to the simulation worker; falls back to the main thread if workers are unavailable
// (for example some browsers opening the single-file build from disk).
import * as Comlink from 'comlink';
import type { SimApi } from './api';
import SimWorker from './worker?worker&inline';

type Remote = Comlink.Remote<SimApi>;
let remote: Remote | null = null;
let local: SimApi | null = null;

export async function getSim(): Promise<{ call: Remote | SimApi; mode: 'worker' | 'main' }> {
  if (remote) return { call: remote, mode: 'worker' };
  if (local) return { call: local, mode: 'main' };
  try {
    const w = new SimWorker();
    const r = Comlink.wrap<SimApi>(w);
    // ping
    await Promise.race([r.power({ areas: 240, arms: 3, m: 100, p: 0.2, icc: 0.05 }), new Promise((_, rej) => setTimeout(() => rej(new Error('worker timeout')), 4000))]);
    remote = r;
    return { call: r, mode: 'worker' };
  } catch (e) {
    console.warn('Worker unavailable, running the simulation on the main thread', e);
    const mod = await import('./api');
    local = mod.api;
    return { call: local, mode: 'main' };
  }
}

export const proxy = Comlink.proxy;
