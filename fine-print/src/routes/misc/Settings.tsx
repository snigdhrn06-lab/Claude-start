import { useState } from 'react';
import { useSettings, type MotionPref, type Theme } from '../../lib/settings';
import { useProfile } from '../../progress/profile';
import { play } from '../../lib/sound';
import { buzz } from '../../lib/haptics';
import { PageHead, Panel } from '../../components/Page';
import { Button } from '../../components/Button';
import { Segmented } from '../../components/Segmented';
import { Switch } from '../../components/Switch';
import { resetRun, useStore } from '../../state/store';
import s from './Settings.module.css';

function downloadData() {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith('fp-') || k.startsWith('fine-print')) { try { data[k] = JSON.parse(localStorage.getItem(k)!); } catch { data[k] = localStorage.getItem(k); } }
  }
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'fine-print-my-data.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Settings() {
  const st = useSettings();
  const profile = useProfile();
  const [confirm, setConfirm] = useState(false);
  const [name, setName] = useState(profile.displayName);
  return (
    <div className={s.wrap}>
      <PageHead eyebrow="Settings" title="Make it yours" />
      <Panel className={s.group} aria-labelledby="set-look">
        <h4 id="set-look">Look and feel</h4>
        <div className={s.row}><div><strong>Theme</strong><p className="muted">Night shift or day shift.</p></div>
          <Segmented label="Theme" value={st.theme} onChange={(v) => st.set({ theme: v as Theme })} options={[{ v: 'dark', label: 'Dark' }, { v: 'light', label: 'Light' }, { v: 'system', label: 'System' }]} /></div>
        <div className={s.row}><div><strong>Motion</strong><p className="muted">Reduced turns off shakes, confetti and parallax, and plays the office as a still scene.</p></div>
          <Segmented label="Motion" value={st.motion} onChange={(v) => st.set({ motion: v as MotionPref })} options={[{ v: 'full', label: 'Full' }, { v: 'reduced', label: 'Reduced' }, { v: 'system', label: 'System' }]} /></div>
      </Panel>
      <Panel className={s.group} aria-labelledby="set-sound">
        <h4 id="set-sound">Sound and haptics</h4>
        <div className={s.row}><div><strong>Sound</strong><p className="muted">Off by default. Every sound also has a visual cue.</p></div>
          <Switch label="Sound" checked={st.sound} onChange={(v) => { st.set({ sound: v }); if (v) setTimeout(() => play('toggle'), 30); }} /></div>
        <div className={s.row}><div><strong>Volume</strong></div>
          <input className={s.range} type="range" min={0} max={100} step={5} value={Math.round(st.volume * 100)} disabled={!st.sound} aria-label="Volume" aria-valuetext={`${Math.round(st.volume * 100)} percent`}
            onChange={(e) => st.set({ volume: Number(e.target.value) / 100 })} onPointerUp={() => play('coin')} /></div>
        <div className={s.row}><div><strong>Haptics</strong><p className="muted">Short vibrations on supported phones.</p></div>
          <Switch label="Haptics" checked={st.haptics} onChange={(v) => { st.set({ haptics: v }); if (v) buzz(15); }} /></div>
      </Panel>
      <Panel className={s.group} aria-labelledby="set-acc">
        <h4 id="set-acc">Account</h4>
        <div className={s.row}><div><strong>Display name</strong><p className="muted">Shown on leaderboards. Nothing else is shared.</p></div>
          <form className={s.nameForm} onSubmit={(e) => { e.preventDefault(); profile.patch({ displayName: name.trim().slice(0, 24) || 'Guest' }); }}>
            <input aria-label="Display name" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
            <Button size="sm" type="submit">Save</Button>
          </form></div>
        <div className={s.row}><div><strong>Sign in</strong><p className="muted">You’re playing as a guest; progress lives on this device. Accounts arrive in a later update and will keep your guest progress.</p></div></div>
      </Panel>
      <Panel className={s.group} aria-labelledby="set-data">
        <h4 id="set-data">Your data</h4>
        <div className={s.row}><div><strong>Download my data</strong><p className="muted">Everything this device has saved, as JSON.</p></div><Button icon="arrowDown" onClick={downloadData}>Download</Button></div>
        <div className={s.row}><div><strong>Delete my progress</strong><p className="muted">Clears runs, XP and settings on this device.</p></div>
          {!confirm ? <Button variant="danger" onClick={() => setConfirm(true)}>Delete…</Button> : (
            <div className={s.confirm}><span>Sure? This can’t be undone.</span>
              <Button variant="danger" onClick={() => { resetRun(); profile.reset(); useStore.getState().startNew(); for (const k of Object.keys(localStorage)) if (k.startsWith('fp-')) localStorage.removeItem(k); location.assign('/play'); }}>Delete everything</Button>
              <Button variant="text" onClick={() => setConfirm(false)}>Keep it</Button></div>)}
        </div>
      </Panel>
    </div>
  );
}
