import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './AppShell';
import { Home } from '../routes/play/Home';
import { Settings } from '../routes/misc/Settings';
import { ComingSoon } from '../routes/misc/ComingSoon';
import { Landing } from '../routes/landing/Landing';

// Game and secondary pages are split out so the shell stays small (budget: 200 KB gzip).
const Tutorial = lazy(() => import('../routes/play/Tutorial'));
const Chapter = lazy(() => import('../routes/play/Chapter'));
const Daily = lazy(() => import('../routes/play/Daily'));
const Recap = lazy(() => import('../routes/play/Recap'));
const Codex = lazy(() => import('../routes/misc/Codex'));
const Profile = lazy(() => import('../routes/misc/Profile'));
const Leaderboard = lazy(() => import('../routes/misc/Leaderboard'));
const Help = lazy(() => import('../routes/misc/Help'));
const Educators = lazy(() => import('../routes/misc/Educators'));
const Share = lazy(() => import('../routes/misc/Share'));
const Privacy = lazy(() => import('../routes/misc/Legal').then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import('../routes/misc/Legal').then((m) => ({ default: m.Terms })));

function Loading() { return <div className="muted" style={{ padding: 32 }} role="status">Loading…</div>; }
const L = (n: ReactNode) => <Suspense fallback={<Loading />}>{n}</Suspense>;

function NotFound() {
  return <ComingSoon eyebrow="404" title="This desk is empty." line="That page doesn’t exist. The game does, though." icon="ghost" />;
}

export const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  {
    element: <AppShell />,
    children: [
      { path: '/play', element: <Home /> },
      { path: '/play/tutorial', element: L(<Tutorial />) },
      { path: '/play/recap', element: L(<Recap />) },
      { path: '/play/c/:chapter', element: L(<Chapter />) },
      { path: '/daily', element: L(<Daily />) },
      { path: '/codex', element: L(<Codex />) },
      { path: '/profile', element: L(<Profile />) },
      { path: '/leaderboard', element: L(<Leaderboard />) },
      { path: '/help', element: L(<Help />) },
      { path: '/settings', element: <Settings /> },
      { path: '/educators', element: L(<Educators />) },
      { path: '/r/:shareId', element: L(<Share />) },
      { path: '/privacy', element: L(<Privacy />) },
      { path: '/terms', element: L(<Terms />) },
      { path: '/play/*', element: <Navigate to="/play" replace /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
