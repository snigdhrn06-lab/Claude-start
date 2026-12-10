import { Component, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, type Screen } from '../../state/store';
import { checkHealth, setUserKey } from '../../ai/client';
import { PatternDefs } from '../../ui/components/Patterns';
import { LedgerRail } from '../../ui/components/LedgerRail';
import { EASE_OUT, usePrefersReducedMotion } from '../../ui/motion';
import { StepRail, type Step } from '../../components/StepRail';
import { Intro } from '../../ui/screens/Intro';
import { Briefing } from '../../ui/screens/Briefing';
import { PlanDesk } from '../../ui/screens/PlanDesk';
import { Floor } from '../../ui/screens/Floor';
import { Results } from '../../ui/screens/Results';
import { Investigate } from '../../ui/screens/Investigate';
import { Inspection } from '../../ui/screens/Inspection';
import { PostMortem } from '../../ui/screens/PostMortem';
import { Report } from '../../ui/screens/Report';
import { Sandbox } from '../../ui/screens/Sandbox';
import { progressEvents, totalTrueValue } from '../../engine';
import { useProfile } from '../../progress/profile';
import { Link } from 'react-router-dom';

/** Chapter 1 stars from the full-year real profit: finish = 1, break even = 2, ₹25L+ = 3. */
export const yearStars = (total: number) => (total >= 25 ? 3 : total >= 0 ? 2 : 1);
const RECORD_KEY = 'fp-ch1-recorded';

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

const STEP_OF: Partial<Record<Screen, Step>> = { plan: 'Plan', floor: 'Run', results: 'Reveal', investigate: 'Dig in', inspection: 'Dig in' };

/** Chapter 1 running on the v1 screens, re-skinned. Replaced step by step in Phase B. */
export function LegacyGame() {
  const screen = useStore((s) => s.screen);
  const predicting = useStore((s) => s.predicting);
  const plans = useStore((s) => s.plans.length);
  const ai = useStore((s) => s.ai);
  const notice = useStore((s) => s.notice);
  const setNotice = useStore((s) => s.setNotice);
  const setAI = useStore((s) => s.setAI);
  const goTo = useStore((s) => s.goTo);
  const [aiOpen, setAiOpen] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    let live = true;
    checkHealth().then((ok) => { if (live) setAI({ checked: true, available: ok }); });
    return () => { live = false; };
  }, [setAI]);
  // Record a finished year in the progression layer once per distinct run.
  const results = useStore((s) => s.game.results);
  const seed = useStore((s) => s.seed);
  useEffect(() => {
    if (results.length < 4 || (screen !== 'report' && screen !== 'postmortem')) return;
    const sig = `${seed}:${JSON.stringify(useStore.getState().plans)}`;
    if (localStorage.getItem(RECORD_KEY) === sig) return;
    localStorage.setItem(RECORD_KEY, sig);
    const total = Math.round(totalTrueValue(results) * 10) / 10;
    useProfile.getState().recordPlay({
      events: results.flatMap(progressEvents), stars: yearStars(total), chapter: 1, value: total, deltaVsStart: total + 37.1,
      predictionsRight: 0, confessions: useStore.getState().interviews.filter((i) => i.evidence && i.disclosed.length > 0).length, whispers: 0, usedUndo: false, pro: true,
    });
  }, [results, screen, seed]);
  // The v1 intro is replaced by the home hub: entering the chapter resumes or starts the run.
  useEffect(() => {
    if (screen !== 'intro') return;
    const st = useStore.getState();
    if (st.plans.length === 0 && !st.startedAt) st.startNew(st.seed);
    else if (st.plans.length === 0) goTo('briefing');
    else if (st.plans.length >= 4) goTo(st.postmortem.step >= 4 ? 'report' : 'postmortem');
    else goTo(st.floorDone[st.plans.length] ? 'results' : 'floor', st.plans.length);
  }, [screen, goTo]);

  let step = STEP_OF[screen];
  if (screen === 'plan' && predicting) step = 'Predict';
  const quarter = screen === 'plan' ? Math.min(4, plans + 1) : Math.max(1, plans);
  const order: Step[] = ['Plan', 'Predict', 'Run', 'Reveal', 'Dig in'];
  const done = step ? order.slice(0, order.indexOf(step)) : [];
  const withRail = !['intro', 'briefing', 'report'].includes(screen);
  return (
    <div className="legacy">
      <PatternDefs />
      {step && <div style={{ marginBottom: 16 }}><StepRail quarter={quarter} of={4} current={step} done={done} /></div>}
      {ai.checked && !ai.available && (
        <div className="banner offline" role="status" style={{ borderRadius: 14, marginBottom: 16 }}>
          <span>AI is offline. RM voices use scripted lines, marked <span className="label-chip scripted">Scripted</span>. The game is unaffected.</span>
          <button className="btn small ghost" onClick={() => setAiOpen(true)}>Use my own key</button>
        </div>
      )}
      {results.length >= 4 && screen === 'report' && (
        <div className="banner notice" role="status" style={{ borderRadius: 14, marginBottom: 16 }}>
          <span>Your year is in. See it as a story: the best and worst moments, your RMs’ year and what you learned.</span>
          <Link className="btn small" to="/play/recap">Watch your season recap</Link>
        </div>
      )}
      {notice && (
        <div className="banner notice" role="status" style={{ borderRadius: 14, marginBottom: 16 }}>
          <span>{notice}</span>
          <button className="btn small ghost" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}
      <div className={`layout ${withRail ? '' : 'full'}`}>
        <div className="main" style={{ padding: withRail ? '0 32px 0 0' : 0 }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={screen} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0 }} transition={{ duration: 0.22, ease: EASE_OUT }}>
              <ScreenBoundary screen={screen}>{SCREENS[screen]()}</ScreenBoundary>
            </motion.div>
          </AnimatePresence>
        </div>
        {withRail && <aside className="rail" aria-label="Desk ledger" style={{ borderRadius: 18 }}><LedgerRail /></aside>}
      </div>
      {aiOpen && <AIModal onClose={() => setAiOpen(false)} />}
    </div>
  );
}
