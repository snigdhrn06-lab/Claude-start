// Error monitoring. Off unless VITE_SENTRY_DSN is set; the SDK loads lazily and never records replays,
// inputs or free text. Everything else in the game works the same with it off.
const DSN = import.meta.env.VITE_SENTRY_DSN as string | undefined;

export function initMonitoring() {
  if (!DSN || typeof window === 'undefined') return;
  import('@sentry/browser').then((S) => {
    S.init({ dsn: DSN, tracesSampleRate: 0, beforeSend: (e) => { if (e.request) delete e.request.cookies; return e; } });
  }).catch(() => {});
}
