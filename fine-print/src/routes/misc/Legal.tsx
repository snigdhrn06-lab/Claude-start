import { PageHead } from '../../components/Page';
import s from './misc.module.css';

// Placeholder legal pages, written plainly. The owner should review them before a public launch.
export function Privacy() {
  return (
    <div className={`${s.page} ${s.prose}`}>
      <PageHead eyebrow="Privacy" title="Privacy" lede="Short version: you can play without telling us anything." />
      <h3>What stays on your device</h3><p>Your progress, settings and plans are saved in your browser’s local storage. You can download or delete them from Settings at any time.</p>
      <h3>If you create an account</h3><p>Only if accounts are switched on. We store your email (for sign-in), display name, progress and Daily Desk scores. Leaderboards show your display name only. You must be 13 or older. We do not knowingly collect data from children.</p>
      <h3>AI features</h3><p>When AI is on, interview questions and reflections you type are sent to our server and to the AI provider to generate a reply. They are not stored by us. Every AI-written line is labelled.</p>
      <h3>Analytics and errors</h3><p>If switched on, we record anonymous events (such as “quarter completed”) and crash reports. We never record what you type. We respect Do Not Track.</p>
      <h3>No ads, no selling</h3><p>We do not show ads or sell data. There are no purchases in the game.</p>
      <p className="muted">Placeholder policy for a teaching project. Contact details to be added by the operator before launch.</p>
    </div>
  );
}
export function Terms() {
  return (
    <div className={`${s.page} ${s.prose}`}>
      <PageHead eyebrow="Terms" title="Terms of use" />
      <p>The Fine Print is a free educational simulation. Kaveri Bank and every person in it are fictional; any resemblance to real banks or people is coincidental. Nothing in the game is financial, legal or HR advice.</p>
      <p>Be kind on leaderboards: display names that are offensive or impersonate others may be removed. Don’t try to break the score verification; if you find a bug, tell us.</p>
      <p>The game is provided as is, without warranties.</p>
      <p className="muted">Placeholder terms for a teaching project, to be reviewed by the operator before launch.</p>
    </div>
  );
}
