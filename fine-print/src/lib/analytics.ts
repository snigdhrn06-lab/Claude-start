// Privacy-first analytics. Off unless VITE_POSTHOG_KEY is set; respects Do Not Track; never sends
// free text, names or emails. Events are a fixed list of names with small numeric/enum properties.
const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? 'https://eu.i.posthog.com';
const dnt = typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || (window as unknown as { doNotTrack?: string }).doNotTrack === '1');
let distinct = '';

function id() {
  if (distinct) return distinct;
  try { distinct = localStorage.getItem('fp-anon-id') ?? ''; if (!distinct) { distinct = crypto.randomUUID(); localStorage.setItem('fp-anon-id', distinct); } } catch { distinct = 'anon'; }
  return distinct;
}

export type EventName = 'game_view' | 'plan_signed' | 'quarter_complete' | 'whisper' | 'share' | 'challenge_link' | 'tutorial_start' | 'daily_view' | 'sign_in' | 'help_ask' | 'page_view';

export function track(event: EventName, props: Record<string, string | number | boolean> = {}) {
  if (!KEY || dnt || typeof window === 'undefined') return;
  const body = JSON.stringify({ api_key: KEY, event, distinct_id: id(), properties: { ...props, $current_url: location.pathname } });
  try { navigator.sendBeacon?.(`${HOST}/capture/`, body) || fetch(`${HOST}/capture/`, { method: 'POST', body, keepalive: true }).catch(() => {}); } catch { /* never break the game for analytics */ }
}
export const analyticsEnabled = () => !!KEY && !dnt;
