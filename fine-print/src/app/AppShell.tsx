import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Wordmark } from '../components/Wordmark';
import { Icon, type IconName } from '../components/Icon';
import { CommandPalette } from '../components/CommandPalette';
import { useSettings } from '../lib/settings';
import { useProfile } from '../progress/profile';
import { levelFromXp } from '../progress/levels';
import { play } from '../lib/sound';
import s from './AppShell.module.css';

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/play', label: 'Play', icon: 'desk' },
  { to: '/daily', label: 'Daily', icon: 'calendar' },
  { to: '/codex', label: 'Codex', icon: 'book' },
  { to: '/profile', label: 'Profile', icon: 'user' },
  { to: '/help', label: 'Help', icon: 'help' },
];

function XpBar() {
  const xp = useProfile((p) => p.xp);
  const { level, into, need, title } = levelFromXp(xp);
  return (
    <NavLink to="/profile" className={s.xp} aria-label={`Level ${level}, ${title}. ${into} of ${need} XP to the next level.`}>
      <span className={s.lvl}>{level}</span>
      <span className={s.xpTrack} aria-hidden="true"><span className={s.xpFill} style={{ width: `${(into / need) * 100}%` }} /></span>
      <span className={s.xpText}>{title}</span>
    </NavLink>
  );
}

function Streak() {
  const streak = useProfile((p) => p.streak);
  const freezes = useProfile((p) => p.freezes);
  return (
    <span className={`${s.streak} ${streak > 0 ? s.lit : ''}`} title={`${streak}-day streak · ${freezes} freeze${freezes === 1 ? '' : 's'}`} aria-label={`${streak}-day streak, ${freezes} freezes`}>
      <Icon name="flame" size={20} /><span className="num">{streak}</span>
    </span>
  );
}

function AvatarMenu() {
  const [open, setOpen] = useState(false);
  const name = useProfile((p) => p.displayName);
  const nav = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('mousedown', close); window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('mousedown', close); window.removeEventListener('keydown', esc); };
  }, [open]);
  const go = (to: string) => { setOpen(false); nav(to); };
  return (
    <div className={s.avatarWrap} ref={ref}>
      <button className={s.avatar} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} aria-label={`Account menu for ${name}`}>{name.slice(0, 1).toUpperCase()}</button>
      {open && (
        <div className={s.menu} role="menu">
          <div className={s.menuHead}><strong>{name}</strong><span className="muted">Playing as a guest. Progress is saved on this device.</span></div>
          <button role="menuitem" onClick={() => go('/profile')}><Icon name="user" size={18} />Profile</button>
          <button role="menuitem" onClick={() => go('/leaderboard')}><Icon name="trophy" size={18} />Leaderboard</button>
          <button role="menuitem" onClick={() => go('/settings')}><Icon name="gear" size={18} />Settings</button>
          <button role="menuitem" onClick={() => { setOpen(false); window.dispatchEvent(new Event('fp:palette')); }}><Icon name="search" size={18} />Search <kbd className={s.kbd}>Ctrl K</kbd></button>
        </div>
      )}
    </div>
  );
}

export function AppShell() {
  const sound = useSettings((x) => x.sound);
  const set = useSettings((x) => x.set);
  const loc = useLocation();
  const main = useRef<HTMLElement>(null);
  useEffect(() => { main.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, [loc.pathname]);
  return (
    <div className={s.shell}>
      <a href="#main" className={s.skip}>Skip to content</a>
      <aside className={s.rail} aria-label="Main">
        <NavLink to="/play" className={s.railMark} aria-label="The Fine Print home"><Wordmark size={15} /></NavLink>
        <nav className={s.railNav}>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `${s.railItem} ${isActive ? s.active : ''}`}>
              <Icon name={n.icon} size={22} /><span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <NavLink to="/settings" className={({ isActive }) => `${s.railItem} ${s.railBottom} ${isActive ? s.active : ''}`}><Icon name="gear" size={22} /><span>Settings</span></NavLink>
      </aside>
      <div className={s.body}>
        <header className={s.top}>
          <NavLink to="/play" className={s.topMark} aria-label="The Fine Print home"><Wordmark size={20} /></NavLink>
          <button className={s.searchBtn} onClick={() => window.dispatchEvent(new Event('fp:palette'))} aria-label="Search (Ctrl K)">
            <Icon name="search" size={18} /><span>Search</span><kbd className={s.kbd}>Ctrl K</kbd>
          </button>
          <div className={s.topRight}>
            <Streak />
            <XpBar />
            <button className={s.iconBtn} onClick={() => { set({ sound: !sound }); if (!sound) setTimeout(() => play('toggle'), 30); }} aria-pressed={sound} aria-label={sound ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on'}>
              <Icon name={sound ? 'soundOn' : 'soundOff'} size={20} />
            </button>
            <AvatarMenu />
          </div>
        </header>
        <main id="main" ref={main} tabIndex={-1} className={s.main}><Outlet /></main>
      </div>
      <nav className={s.tabs} aria-label="Main">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => `${s.tab} ${isActive ? s.active : ''}`}><Icon name={n.icon} size={22} /><span>{n.label}</span></NavLink>
        ))}
      </nav>
      <CommandPalette />
    </div>
  );
}
