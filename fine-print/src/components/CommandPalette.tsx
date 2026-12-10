import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { TERMS } from '../content/terms';
import { useSettings } from '../lib/settings';
import s from './CommandPalette.module.css';

interface Item { id: string; label: string; hint?: string; keywords?: string; group: 'Go to' | 'Actions' | 'Glossary'; icon: IconName; run: () => void }

/** ⌘K / Ctrl+K from anywhere: routes, actions and glossary terms. Help and Codex join the index in later phases. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const nav = useNavigate();
  const settings = useSettings();
  const input = useRef<HTMLInputElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('fp:palette', onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('fp:palette', onOpen); };
  }, []);
  useEffect(() => {
    if (open) { prevFocus.current = document.activeElement as HTMLElement; setQ(''); setSel(0); setTimeout(() => input.current?.focus(), 0); }
    else prevFocus.current?.focus?.();
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const go = (path: string) => () => nav(path);
    return [
      { id: 'play', label: 'Play', hint: 'Home', group: 'Go to', icon: 'desk', run: go('/play') },
      { id: 'tutorial', label: 'Start the tutorial', hint: 'First day', group: 'Go to', icon: 'play', run: go('/play/tutorial') },
      { id: 'c1', label: 'Chapter 1: The desk', group: 'Go to', icon: 'desk', run: go('/play/c/1') },
      { id: 'daily', label: 'Start Daily Desk', group: 'Go to', icon: 'calendar', run: go('/daily') },
      { id: 'codex', label: 'Codex', hint: 'Concepts you’ve discovered', group: 'Go to', icon: 'book', run: go('/codex') },
      { id: 'profile', label: 'Profile', group: 'Go to', icon: 'user', run: go('/profile') },
      { id: 'lb', label: 'Leaderboard', group: 'Go to', icon: 'trophy', run: go('/leaderboard') },
      { id: 'help', label: 'Help centre', group: 'Go to', icon: 'help', run: go('/help') },
      { id: 'settings', label: 'Settings', group: 'Go to', icon: 'gear', run: go('/settings') },
      { id: 'sound', label: settings.sound ? 'Turn sound off' : 'Turn sound on', group: 'Actions', icon: settings.sound ? 'soundOff' : 'soundOn', run: () => settings.set({ sound: !settings.sound }) },
      { id: 'theme', label: document.documentElement.dataset.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode', group: 'Actions', icon: 'moon', run: () => settings.set({ theme: document.documentElement.dataset.theme === 'light' ? 'dark' : 'light' }) },
      { id: 'motion', label: settings.motion === 'reduced' ? 'Use full motion' : 'Reduce motion', group: 'Actions', icon: 'sparkle', run: () => settings.set({ motion: settings.motion === 'reduced' ? 'full' : 'reduced' }) },
      ...Object.entries(TERMS).map(([id, t]) => ({ id: `t-${id}`, label: t.label, hint: t.card, group: 'Glossary' as const, icon: 'book' as IconName, keywords: 'tech' in t ? t.tech : '', run: go(`/help?term=${id}`) })),
    ];
  }, [nav, settings]);

  const results = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return items.filter((i) => i.group !== 'Glossary');
    return items.filter((i) => `${i.label} ${i.hint ?? ''} ${i.keywords ?? ''}`.toLowerCase().includes(n));
  }, [items, q]);

  if (!open) return null;
  const run = (i: Item) => { setOpen(false); i.run(); };
  return (
    <div className={s.back} onMouseDown={() => setOpen(false)}>
      <div className={s.panel} role="dialog" aria-modal="true" aria-label="Command palette" onMouseDown={(e) => e.stopPropagation()}>
        <div className={s.search}>
          <Icon name="search" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} placeholder="Search actions, pages and terms…" aria-label="Search"
            role="combobox" aria-expanded="true" aria-controls="fp-palette-list" aria-activedescendant={results[sel] ? `pal-${results[sel].id}` : undefined}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((x) => Math.min(results.length - 1, x + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((x) => Math.max(0, x - 1)); }
              if (e.key === 'Enter' && results[sel]) { e.preventDefault(); run(results[sel]); }
            }} />
          <kbd className={s.kbd}>Esc</kbd>
        </div>
        <ul id="fp-palette-list" role="listbox" className={s.list}>
          {results.length === 0 && <li className={s.empty}>Nothing matches “{q}”.</li>}
          {results.map((i, idx) => (
            <li key={i.id} id={`pal-${i.id}`} role="option" aria-selected={idx === sel} className={`${s.item} ${idx === sel ? s.sel : ''}`} onMouseEnter={() => setSel(idx)} onClick={() => run(i)}>
              <Icon name={i.icon} size={18} />
              <span className={s.label}>{i.label}{i.hint && <span className={s.hint}>{i.hint}</span>}</span>
              <span className={s.group}>{i.group}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
