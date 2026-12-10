import { useSettings } from './settings';
export function buzz(ms: number | number[] = 15) {
  if (!useSettings.getState().haptics) return;
  try { navigator.vibrate?.(ms); } catch { /* unsupported */ }
}
