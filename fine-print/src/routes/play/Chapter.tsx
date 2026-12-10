import { lazy, Suspense, useMemo } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { chapterById } from '../../engine';
import { QuarterGame } from '../../game/QuarterGame';
import { useProfile } from '../../progress/profile';
import { chapterUnlocked, unlockHint } from '../../progress/gates';
import { Icon } from '../../components/Icon';
import { PageHead } from '../../components/Page';

const LegacyGame = lazy(() => import('../game/LegacyGame').then((m) => ({ default: m.LegacyGame })));

export function Chapter() {
  const { chapter } = useParams();
  const n = Number(chapter);
  const profile = useProfile();
  const c = chapterById(n);
  const cfg = useMemo(() => c && c.kind === 'quarter' ? {
    key: c.scenario.id, scenario: c.scenario, target: c.target, eyebrow: `Chapter ${c.n}`, title: c.title, hook: c.hook, kind: 'chapter' as const, chapter: c.n,
    next: chapterById(c.n + 1) ? { label: `Chapter ${c.n + 1}: ${chapterById(c.n + 1)!.title}`, to: `/play/c/${c.n + 1}` } : { label: 'Try today’s Daily Desk', to: '/daily' },
  } : null, [c]);
  if (!c) return <Navigate to="/play" replace />;
  if (n === 0) return <Navigate to="/play/tutorial" replace />;
  if (!chapterUnlocked(n, profile)) {
    return (
      <div style={{ maxWidth: 640, margin: '0 auto', display: 'grid', gap: 16 }}>
        <PageHead eyebrow={`Chapter ${n} · locked`} title={c.title} lede={c.hook} />
        <p style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="lock" size={18} /> {unlockHint(n)}</p>
        <Link to="/play">Back to the desk</Link>
      </div>
    );
  }
  if (c.kind === 'year') return <Suspense fallback={<p className="muted">Opening the desk…</p>}><LegacyGame /></Suspense>;
  return <QuarterGame key={cfg!.key} cfg={cfg!} />;
}
export default Chapter;
