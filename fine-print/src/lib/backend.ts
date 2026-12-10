// Optional backend (Supabase). Off unless VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.
// The SDK is loaded lazily, so guests never download it. Guest play always works; signing in merges
// local progress into the account (never the other way round without the player's say-so).
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Plan } from '../engine';
import { DEFAULT_PROFILE, type Profile } from '../progress/profile';

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const backendEnabled = !!(URL_ && ANON);

let clientP: Promise<SupabaseClient> | null = null;
export function client(): Promise<SupabaseClient> | null {
  if (!backendEnabled) return null;
  clientP ??= import('@supabase/supabase-js').then((m) => m.createClient(URL_!, ANON!, { auth: { persistSession: true, detectSessionInUrl: true } }));
  return clientP;
}

export async function currentUser(): Promise<User | null> {
  const c = await client();
  if (!c) return null;
  const { data } = await c.auth.getUser();
  return data.user ?? null;
}

export async function signInWithEmail(email: string): Promise<string | null> {
  const c = await client();
  if (!c) return 'Accounts are not switched on.';
  const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/profile` } });
  return error ? error.message : null;
}
export async function signInWithGoogle(): Promise<string | null> {
  const c = await client();
  if (!c) return 'Accounts are not switched on.';
  const { error } = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/profile` } });
  return error ? error.message : null;
}
export async function signOut() { const c = await client(); await c?.auth.signOut(); }

/** Merge rule: take the larger of every counter, the union of every collection, the better of every score. */
export function mergeProfiles(a: Profile, b: Partial<Profile>): Profile {
  const B = { ...DEFAULT_PROFILE, ...b } as Profile;
  const chapters: Profile['chapters'] = { ...B.chapters };
  for (const [k, v] of Object.entries(a.chapters)) {
    const o = chapters[k];
    chapters[k] = o ? { stars: Math.max(o.stars, v.stars), best: Math.max(o.best, v.best) } : v;
  }
  return {
    ...a,
    displayName: a.displayName !== 'Guest' ? a.displayName : B.displayName,
    xp: Math.max(a.xp, B.xp), streak: Math.max(a.streak, B.streak), bestStreak: Math.max(a.bestStreak, B.bestStreak),
    freezes: Math.max(a.freezes, B.freezes), insight: Math.max(a.insight, B.insight), plays: Math.max(a.plays, B.plays),
    lastActiveDay: [a.lastActiveDay, B.lastActiveDay].filter(Boolean).sort().pop() ?? null,
    chapters, codex: [...new Set([...a.codex, ...B.codex])], achievements: [...new Set([...a.achievements, ...B.achievements])],
    daily: { ...B.daily, ...a.daily }, tutorialDone: a.tutorialDone || B.tutorialDone,
  };
}

/** Pull the account's profile, merge with the guest one, and push the result. Returns the merged profile. */
export async function syncProfile(local: Profile): Promise<Profile | null> {
  const c = await client();
  const user = await currentUser();
  if (!c || !user) return null;
  const { data } = await c.from('profiles').select('data, display_name').eq('id', user.id).maybeSingle();
  const merged = mergeProfiles(local, (data?.data as Partial<Profile>) ?? {});
  await c.from('profiles').upsert({ id: user.id, display_name: merged.displayName.slice(0, 24), xp: merged.xp, data: merged, updated_at: new Date().toISOString() });
  await c.from('achievements').upsert(merged.achievements.map((a) => ({ user_id: user.id, achievement_id: a })), { onConflict: 'user_id,achievement_id', ignoreDuplicates: true });
  await c.from('codex').upsert(merged.codex.map((id) => ({ user_id: user.id, card_id: id })), { onConflict: 'user_id,card_id', ignoreDuplicates: true });
  return merged;
}

/** Scores are submitted as plans; the server re-simulates and stores the verified value. */
export async function submitDaily(date: string, plan: Plan): Promise<{ ok: boolean; value?: number; error?: string }> {
  const c = await client();
  if (!c) return { ok: false, error: 'offline' };
  const { data } = await c.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: 'signed-out' };
  const r = await fetch('/api/verify', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ kind: 'daily', date, plan }) });
  const j = await r.json().catch(() => ({}));
  return r.ok ? { ok: true, value: j.value } : { ok: false, error: j.error ?? `HTTP ${r.status}` };
}

export interface BoardRow { display_name: string; value: number; stars: number }
export async function dailyBoard(date: string): Promise<BoardRow[] | null> {
  const c = await client();
  if (!c) return null;
  const { data, error } = await c.from('daily_leaderboard').select('display_name, value, stars').eq('date', date).order('value', { ascending: false }).limit(50);
  return error ? null : (data as BoardRow[]);
}
