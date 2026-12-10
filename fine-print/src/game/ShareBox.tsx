import { useState } from 'react';
import type { Plan, QuarterResult } from '../engine';
import { Button } from '../components/Button';
import { useProfile } from '../progress/profile';
import { track } from '../lib/analytics';
import { dailyGrid, encodeShare, shareText } from './share';
import { drawCard } from './card';
import s from './game.module.css';

/** Share as text (emoji grid), as a verifiable challenge link, or as an image card. No account needed. */
export function ShareBox({ kind, id, plan, value, stars, result }: { kind: 'daily' | 'chapter'; id: string; plan: Plan; value: number; stars: number; result: QuarterResult }) {
  const name = useProfile((p) => p.displayName);
  const [note, setNote] = useState('');
  const grid = dailyGrid(result);
  const url = `${location.origin}/r/${encodeShare({ k: kind, id, p: plan, v: value, s: stars, n: name })}`;
  const text = shareText({ kind, id, stars, value, grid, url });
  async function share() {
    track('share', { kind });
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      setNote('Copied. Paste it anywhere.');
    } catch { setNote('Couldn’t open the share sheet. Select the text below to copy it.'); }
  }
  async function image() {
    const blob = await drawCard({ kind, id, stars, value, grid, name });
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fine-print-${kind}-${id}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  return (
    <div className={s.shareBox}>
      <pre className={s.grid} aria-label="Share text">{text}</pre>
      <div className={s.chips}>
        <Button size="sm" variant="secondary" icon="share" onClick={share}>Share result</Button>
        <Button size="sm" variant="secondary" icon="copy" onClick={async () => { await navigator.clipboard?.writeText(url).catch(() => {}); setNote('Challenge link copied.'); track('challenge_link', { kind }); }}>Copy challenge link</Button>
        <Button size="sm" variant="text" icon="chart" onClick={image}>Save image card</Button>
      </div>
      <p className={s.help} role="status">{note}</p>
    </div>
  );
}
