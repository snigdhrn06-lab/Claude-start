import { Component, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore, workingQuarter, type Screen } from './state/store';
import { checkHealth, setUserKey } from './ai/client';
import { PatternDefs } from './ui/components/Patterns';
import { LedgerRail } from './ui/components/LedgerRail';
import { EASE_OUT, usePrefersReducedMotion } from './ui/motion';
import { Intro } from './ui/screens/Intro';
import { Briefing } from './ui/screens/Briefing';
import { PlanDesk } from './ui/screens/PlanDesk';
import { Floor } from './ui/screens/Floor';
import { Results } from './ui/screens/Results';
import { Investigate } from './ui/screens/Investigate';
import { Inspection } from './ui/screens/Inspection';
import { PostMortem } from './ui/screens/PostMortem';
import { Report } from './ui/screens/Report';
import { Sandbox } from './ui/screens/Sandbox';

class ScreenBoundary extends Component<{ children: ReactNode; screen: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidUpdate(prev: { screen: string }) { if (prev.screen !== this.props.screen && this.state.error) this.setState({ error: null }); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="err-box" role="alert">
        <h3>This page hit a problem.</h3>
        <p className="small">Your run is saved. You can go back to the plan desk or reload; nothing you have signed is lost.</p>
        <p className="tiny mono">{this.state.error.message}</p>
        <div className="btn-row">
          <button className="btn" onClick={() => { this.setState({ error: null }); useStore.getState().goTo('plan'); }}>Back to the plan desk</button>
          <button className="btn ghost" onClick={() => location.reload()}>Reload</button>
        </div>
      </div>
    );
  }
}

const SCREENS: Record<Screen, () => ReactNode> = {
  intro: () => <Intro />, briefing: () => <Briefing />, plan: () => <PlanDesk />, floor: () => <Floor />, results: () => <Results />,
  investigate: () => <Investigate />, inspection: () => <Inspection />, postmortem: () => <PostMortem />, report: () => <Report />, sandbox: () => <Sandbox />,
};

function QuarterTrack() {
  const plans = useStore((s) => s.plans.length);
  const screen = useStore((s) => s.screen);
  const wq = workingQuarter({ plans: new Array(plans) });
  const post = ['postmortem', 'report', 'sandbox'].includes(screen);
  return (
    <ol className="qtrack" aria-label="Progress through the year">
      {[1, 2, 3, 4].map((q) => {
        const done = q <= plans;
        const cur = !post && (q === wq && ['plan', 'floor'].includes(screen) || (q === plans && ['results', 'investigate', 'inspection'].includes(screen)));
        return <li key={q} className={`${done ? 'done' : ''} ${cur ? 'current' : ''}`} aria-current={cur ? 'step' : undefined}>Q{q}</li>;
      })}
      <li className={post ? 'current' : ''}>Review</li>
    </ol>
  );
}

function AIModal({ onClose }: { onClose: () => void }) {
  const ai = useStore((s) => s.ai);
  const setAI = useStore((s) => s.setAI);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const tryKey = async () => {
    setBusy(true); setMsg(null);
    setUserKey(key);
    const ok = await checkHealth();
    setBusy(false);
    if (ok) { setAI({ available: true, userKey: 'session' }); setMsg('Connected for this session. The key is held in memory only and is gone when you close the tab.'); }
    else { setUserKey(null); setMsg('That key did not work, or the server already has its own key. Scripted mode stays on.'); }
  };
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ai-title" onClick={(e) => e.stopPropagation()}>
        <h3 id="ai-title">AI voices</h3>
        <p className="small">The simulation's numbers always come from the engine. AI only writes words: RM chatter, interview replies, the Board's memo and the post-mortem coach. Every AI line is checked against the engine's facts and labelled <span className="label-chip ai">AI</span>; anything else is labelled <span className="label-chip scripted">Scripted</span>.</p>
        <p className="small"><strong>Status:</strong> {ai.available ? 'AI is on.' : 'AI is offline; scripted text is in use.'}</p>
        {!ai.available && (
          <>
            <label htmlFor="userkey" className="small">Optional: paste your own Anthropic API key for this session only. It is sent only to this site's server, never stored.</label>
            <input id="userkey" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="sk-ant-…" style={{ margin: '8px 0' }} />
            <div className="btn-row"><button className="btn primary" disabled={!key.trim() || busy} onClick={tryKey}>{busy ? 'Checking…' : 'Use this key'}</button></div>
          </>
        )}
        {msg && <p className="small" role="status" style={{ marginTop: 12 }}>{msg}</p>}
        <div className="btn-row" style={{ marginTop: 16 }}><button className="btn" onClick={onClose} autoFocus>Close</button></div>
      </div>
    </div>
  );
}

export function App() {
  const screen = useStore((s) => s.screen);
  const ai = useStore((s) => s.ai);
  const notice = useStore((s) => s.notice);
  const setNotice = useStore((s) => s.setNotice);
  const setAI = useStore((s) => s.setAI);
  const [aiOpen, setAiOpen] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    let live = true;
    checkHealth().then((ok) => { if (live) setAI({ checked: true, available: ok }); });
    return () => { live = false; };
  }, [setAI]);

  useEffect(() => { window.scrollTo({ top: 0 }); document.getElementById('main')?.focus({ preventScroll: true }); }, [screen]);

  const withRail = !['intro', 'briefing', 'report'].includes(screen);
  return (
    <div className="app">
      <a href="#main" className="skip-link">Skip to content</a>
      <PatternDefs />
      {screen !== 'intro' && (
        <header className="masthead">
          <p className="wordmark">The Fine Print<small>Kaveri Bank · Bengaluru wealth desk</small></p>
          <div className="masthead-right">
            <QuarterTrack />
            <button className={`ai-chip ${ai.available ? 'on' : 'off'}`} onClick={() => setAiOpen(true)} aria-label={ai.available ? 'AI voices on. Open AI settings' : 'Scripted mode. Open AI settings'}>
              {ai.available ? 'AI ON' : ai.checked ? 'SCRIPTED' : 'CHECKING'}
            </button>
          </div>
        </header>
      )}
      {ai.checked && !ai.available && screen !== 'intro' && (
        <div className="banner offline" role="status">
          <span>AI is offline. RM voices, the Board memo and coaching use scripted text, marked <span className="label-chip scripted">Scripted</span>. The simulation is unaffected.</span>
          <button className="btn small ghost" onClick={() => setAiOpen(true)}>Use my own key</button>
        </div>
      )}
      {notice && (
        <div className="banner notice" role="status">
          <span>{notice}</span>
          <button className="btn small ghost" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}
      <div className={`layout ${withRail ? '' : 'full'}`}>
        <main id="main" tabIndex={-1} className={screen === 'intro' ? '' : 'main'} style={{ outline: 'none' }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={screen} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0 }} transition={{ duration: 0.22, ease: EASE_OUT }}>
              <ScreenBoundary screen={screen}>{SCREENS[screen]()}</ScreenBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
        {withRail && <aside className="rail" aria-label="Desk ledger"><LedgerRail /></aside>}
      </div>
      {aiOpen && <AIModal onClose={() => setAiOpen(false)} />}
    </div>
  );
}
