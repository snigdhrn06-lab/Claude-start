// Server-side score verification. The client sends a plan, never a score: we re-run the shared
// engine (packages/engine) and store what it says. One scored Daily Desk per user per date.
import { applyScenario, dailyScenario, istDate, playScenario, sanitisePlan, starThresholds, starsFor } from '../packages/engine/src/index.js';

export interface VerifyEnv { SUPABASE_URL?: string; SUPABASE_SERVICE_ROLE_KEY?: string; SUPABASE_ANON_KEY?: string }
export interface VerifyOut { status: number; body: Record<string, unknown> }
export type Fetch = typeof fetch;

const RATE = 20; // submissions per IP per hour
const hits = new Map<string, { n: number; reset: number }>();
function limited(ip: string, now: number) {
  const h = hits.get(ip);
  if (!h || h.reset < now) { hits.set(ip, { n: 1, reset: now + 3_600_000 }); return false; }
  return ++h.n > RATE;
}

/** Pure scoring step, also used by tests: the value the engine gives this plan on this date. */
export function scoreDaily(date: string, rawPlan: unknown) {
  const { scenario } = dailyScenario(date);
  const plan = applyScenario(scenario, sanitisePlan((rawPlan ?? {}) as never));
  const r = playScenario(scenario, plan, { counterfactuals: false });
  const stars = starsFor(r.value, starThresholds(scenario));
  return { value: r.value, stars, plan };
}

export async function handleVerify(method: string, raw: string, auth: string, ip: string, env: VerifyEnv, now = Date.now(), f: Fetch = fetch): Promise<VerifyOut> {
  if (method !== 'POST') return { status: 405, body: { error: 'Method not allowed' } };
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return { status: 503, body: { enabled: false, error: 'Backend not configured' } };
  if (raw.length > 4096) return { status: 413, body: { error: 'Payload too large' } };
  if (limited(ip, now)) return { status: 429, body: { error: 'Too many submissions' } };
  let body: { kind?: string; date?: string; plan?: unknown };
  try { body = JSON.parse(raw); } catch { return { status: 400, body: { error: 'Invalid JSON' } }; }
  const today = istDate(new Date(now));
  const yesterday = istDate(new Date(now - 86_400_000));
  if (body.kind !== 'daily' || (body.date !== today && body.date !== yesterday)) return { status: 400, body: { error: 'Only today’s or yesterday’s Daily Desk can be submitted' } };
  const token = auth.replace(/^Bearer\s+/i, '');
  if (!token) return { status: 401, body: { error: 'Sign in to submit' } };
  const u = await f(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { Authorization: `Bearer ${token}`, apikey: env.SUPABASE_ANON_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY } });
  if (!u.ok) return { status: 401, body: { error: 'Session expired' } };
  const user = (await u.json()) as { id?: string };
  if (!user.id) return { status: 401, body: { error: 'Session expired' } };
  const { value, stars, plan } = scoreDaily(body.date, body.plan);
  const ins = await f(`${env.SUPABASE_URL}/rest/v1/daily_scores?on_conflict=user_id,date`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: user.id, date: body.date, value, stars, plan }),
  });
  if (!ins.ok) return { status: 502, body: { error: 'Could not save the score' } };
  return { status: 200, body: { value, stars } };
}
