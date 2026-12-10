// Share links carry the plan, not just the score: /r/:id re-runs the engine to verify the claim.
import { sanitisePlan, type Plan, type QuarterResult } from '../engine';

export interface SharePayload { k: 'daily' | 'chapter'; id: string; p: Plan; v: number; s: number; n: string }

const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export function encodeShare(p: SharePayload): string {
  return b64url(JSON.stringify({ ...p, n: p.n.slice(0, 24) }));
}
export function decodeShare(id: string): SharePayload | null {
  try {
    const o = JSON.parse(unb64url(id));
    if ((o.k !== 'daily' && o.k !== 'chapter') || typeof o.id !== 'string' || typeof o.v !== 'number') return null;
    return { k: o.k, id: String(o.id).slice(0, 16), p: sanitisePlan(o.p ?? {}), v: o.v, s: Math.max(0, Math.min(3, Number(o.s) || 0)), n: String(o.n ?? 'A player').slice(0, 24) };
  } catch { return null; }
}

/** One emoji per RM, in desk order: green = earned the bank money, red = cost it, yellow = about even. */
export function dailyGrid(r: QuarterResult): string {
  const row = [...r.rms].sort((a, b) => a.slot - b.slot).map((x) => (x.trueValueOrigin > 0.5 ? '🟩' : x.trueValueOrigin < -0.5 ? '🟥' : '🟨')).join('');
  const ghosts = Math.round(r.desk.ghostAccounts);
  const planes = r.rms.filter((x) => x.unsuitable > 0.5).length;
  return `${row}\n👻 ${ghosts} · ✈️ ${planes}`;
}

export function shareText(o: { kind: 'daily' | 'chapter'; id: string; stars: number; value: number; grid: string; url: string }): string {
  const head = o.kind === 'daily' ? `The Fine Print · Daily Desk ${o.id}` : `The Fine Print · Chapter ${o.id}`;
  const stars = '⭐'.repeat(o.stars) + '☆'.repeat(3 - o.stars);
  const v = `${o.value >= 0 ? '+' : '−'}₹${Math.abs(o.value).toFixed(1)}L real profit`;
  return `${head}\n${stars} ${v}\n${o.grid}\n${o.url}`;
}
