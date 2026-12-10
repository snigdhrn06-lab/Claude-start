import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { AppShell } from './AppShell';
import { Home } from '../routes/play/Home';
import { Settings } from '../routes/misc/Settings';
import { ComingSoon } from '../routes/misc/ComingSoon';
import { Landing } from '../routes/landing/Landing';

const LegacyGame = lazy(() => import('../routes/game/LegacyGame').then((m) => ({ default: m.LegacyGame })));

function Loading() { return <div className="muted" style={{ padding: 32 }} role="status">Loading…</div>; }
const Lazy = ({ children }: { children: React.ReactNode }) => <Suspense fallback={<Loading />}>{children}</Suspense>;

function NotFound() {
  return <ComingSoon eyebrow="404" title="This desk is empty." line="That page doesn’t exist. The game does, though." icon="ghost" phase="no phase at all" />;
}

export const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  {
    element: <AppShell />,
    children: [
      { path: '/play', element: <Home /> },
      { path: '/play/tutorial', element: <ComingSoon eyebrow="Chapter 0" title="First day" line="A three-minute playable tutorial: two salespeople, one rule." icon="play" phase="Phase B" /> },
      { path: '/play/c/1', element: <Lazy><LegacyGame /></Lazy> },
      { path: '/play/c/:chapter', element: <ComingSoon eyebrow="Campaign" title="Locked chapter" line="Chapters 2 to 4 open with stars from earlier chapters." icon="lock" phase="Phase C" /> },
      { path: '/daily', element: <ComingSoon eyebrow="Daily Desk" title="A new twist every day" line="Same scenario for everyone, one scored try, a shareable result." icon="calendar" phase="Phase D" /> },
      { path: '/codex', element: <ComingSoon eyebrow="Codex" title="Nothing here yet. Go break something." line="Concept cards you discover by playing: Goodhart’s law, the ratchet effect and 16 more." icon="book" phase="Phase C" /> },
      { path: '/profile', element: <ComingSoon eyebrow="Profile" title="Your career so far" line="Level, title, stars, achievements and your best Daily Desk results." icon="user" phase="Phase C" /> },
      { path: '/leaderboard', element: <ComingSoon eyebrow="Leaderboard" title="Today’s desk" line="Daily and weekly boards with server-checked scores." icon="trophy" phase="Phase E" /> },
      { path: '/help', element: <ComingSoon eyebrow="Help" title="How the game works" line="Searchable articles, a glossary and an assistant that explains rules without spoiling answers." icon="help" phase="Phase F" /> },
      { path: '/settings', element: <Settings /> },
      { path: '/educators', element: <ComingSoon eyebrow="For educators" title="Run it in class" line="What students learn and how to run a 45-minute session." icon="book" phase="Phase F" /> },
      { path: '/r/:shareId', element: <ComingSoon eyebrow="Shared result" title="A shared desk" line="Shared results and challenge links." icon="share" phase="Phase D" /> },
      { path: '/privacy', element: <ComingSoon eyebrow="Draft" title="Privacy policy" line="Placeholder: to be replaced by the owner." icon="shield" phase="Phase F" /> },
      { path: '/terms', element: <ComingSoon eyebrow="Draft" title="Terms of use" line="Placeholder: to be replaced by the owner." icon="shield" phase="Phase F" /> },
      { path: '/play/*', element: <Navigate to="/play" replace /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
export { Outlet };
