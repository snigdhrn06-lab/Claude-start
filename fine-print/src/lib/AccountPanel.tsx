import { useEffect, useState } from 'react';
import { backendEnabled, currentUser, signInWithEmail, signInWithGoogle, signOut, submitDaily, syncProfile } from './backend';
import { useProfile } from '../progress/profile';
import { useSessions } from '../game/session';
import { applyScenario, dailyScenario } from '../engine';
import { track } from './analytics';
import { Button } from '../components/Button';
import { Switch } from '../components/Switch';
import s from '../routes/misc/misc.module.css';

/** Sign-in is optional and never gates play. 13+ age gate on account creation. No dark patterns. */
export function AccountPanel() {
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [email, setEmail] = useState('');
  const [age, setAge] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { if (backendEnabled) currentUser().then((u) => setUser(u ? { email: u.email } : null)); }, []);

  if (!backendEnabled) {
    return (
      <section className={s.panel} aria-labelledby="acc-h">
        <h3 id="acc-h">Account</h3>
        <p className="muted">You’re playing as a guest, and that’s fine: everything works. Accounts (to sync across devices and join global leaderboards) aren’t switched on for this copy of the game. You can download your progress any time in Settings.</p>
      </section>
    );
  }
  async function sync() {
    const merged = await syncProfile(useProfile.getState());
    if (merged) { useProfile.getState().replace(merged); setMsg('Synced. Your guest progress is now in your account.'); }
    for (const [d, r] of Object.entries(useProfile.getState().daily)) {
      const sess = useSessions.getState().sessions[`daily-${d}`];
      if (sess?.signed && r) await submitDaily(d, applyScenario(dailyScenario(d).scenario, sess.signed));
    }
  }
  if (user) {
    return (
      <section className={s.panel} aria-labelledby="acc-h">
        <h3 id="acc-h">Account</h3>
        <p className="muted">Signed in{user.email ? ` as ${user.email}` : ''}. Leaderboards show your display name only.</p>
        <div className={s.row}><Button variant="secondary" onClick={sync}>Sync progress now</Button><Button variant="text" onClick={async () => { await signOut(); setUser(null); }}>Sign out</Button></div>
        <p role="status" className="muted">{msg}</p>
      </section>
    );
  }
  return (
    <section className={s.panel} aria-labelledby="acc-h">
      <h3 id="acc-h">Save your progress (optional)</h3>
      <p className="muted">Sign in to keep your progress across devices and appear on the global Daily Desk board. Your guest progress comes with you. We never show your email to anyone.</p>
      <form className={s.form} onSubmit={async (e) => { e.preventDefault(); if (!age) { setMsg('Please confirm you are 13 or older.'); return; } const err = await signInWithEmail(email); track('sign_in', { method: 'email' }); setMsg(err ?? 'Check your inbox for a sign-in link.'); }}>
        <label className={s.field}><span>Email</span><input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <Switch label="I am 13 or older" checked={age} onChange={setAge} />
        <div className={s.row}><Button type="submit" variant="primary">Email me a sign-in link</Button><Button type="button" variant="secondary" onClick={async () => { if (!age) { setMsg('Please confirm you are 13 or older.'); return; } track('sign_in', { method: 'google' }); const err = await signInWithGoogle(); if (err) setMsg(err); }}>Continue with Google</Button></div>
      </form>
      <p role="status" className="muted">{msg}</p>
    </section>
  );
}
