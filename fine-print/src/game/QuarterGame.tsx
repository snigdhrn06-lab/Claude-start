import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  playScenario, progressEvents, scenarioState, starThresholds, starsFor, whisper as runWhisper,
  type Plan, type Scenario, type Modifier,
} from '../engine';
import { StepRail, type Step } from '../components/StepRail';
import { PrimaryDock } from '../components/PrimaryDock';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { useProfile, type Rewards } from '../progress/profile';
import { track } from '../lib/analytics';
import { withViewTransition } from '../lib/motion';
import { play as sfx } from '../lib/sound';
import { PlanBuilder } from './PlanBuilder';
import { Predict } from './Predict';
import { Office } from './Office';
import { Reveal, predictionChips } from './Reveal';
import { DigIn } from './DigIn';
import { useSessions, ORDER, type GStep } from './session';
import { useAIAvailable } from './useAI';
import { dailyGrid } from './share';
import { ShareBox } from './ShareBox';
import s from './game.module.css';

const STEP_NAME: Record<GStep, Step> = { plan: 'Plan', predict: 'Predict', run: 'Run', reveal: 'Reveal', dig: 'Dig in' };
const NAME_STEP = Object.fromEntries(Object.entries(STEP_NAME).map(([k, v]) => [v, k])) as Record<Step, GStep>;

export interface GameConfig {
  key: string;
  scenario: Scenario;
  eyebrow: string;
  title: string;
  hook: string;
  kind: 'tutorial' | 'chapter' | 'daily';
  chapter: number | null;
  target?: Plan;
  dailyDate?: string;
  modifiers?: Modifier[];
  /** Daily Desk: a second play is practice and is not scored. */
  practice?: boolean;
  next?: { label: string; to: string };
}

const COACH: Partial<Record<GStep, string>> = {
  plan: 'Slide the dial. Paying for new accounts sounds sensible: the bank wants customers.',
  predict: 'Make a bet. Who do you think the plan pays most?',
  run: 'Thirteen weeks in a few seconds. Watch for ghosts.',
  reveal: 'Left: what your plan paid. Right: what each RM was really worth.',
  dig: 'Every rupee has a reason. Click an RM to see theirs.',
};

export function QuarterGame({ cfg }: { cfg: GameConfig }) {
  const nav = useNavigate();
  const sc = cfg.scenario;
  const { ensure, update, setPlan, undo, redo, go, reset } = useSessions();
  const sess = useSessions((st) => st.sessions[cfg.key]) ?? ensure(cfg.key, sc.start);
  const profile = useProfile();
  const aiOn = useAIAvailable();
  const tutorial = cfg.kind === 'tutorial';
  const [done, setDone] = useState(false);
  const [busyRun, setBusyRun] = useState(false);

  const state = useMemo(() => scenarioState(sc), [sc]);
  const thresholds = useMemo(() => starThresholds(sc, state, cfg.target), [sc, state, cfg.target]);
  const played = useMemo(() => (sess.signed ? playScenario(sc, sess.signed, {}, state) : null), [sc, sess.signed, state]);
  const stars = played ? starsFor(played.value, thresholds) : 0;
  const [rewards, setRewards] = useState<Rewards | null>(null);

  useEffect(() => { track('game_view', { kind: cfg.kind, key: cfg.key }); }, [cfg.kind, cfg.key]);

  // Record the play once, when the reveal is first reached.
  useEffect(() => {
    if (!played || sess.recorded || ORDER.indexOf(sess.step) < ORDER.indexOf('reveal')) return;
    const chips = predictionChips(played.result, sess.prediction, played.value, thresholds.start, tutorial);
    const daily = cfg.kind === 'daily' && !cfg.practice && cfg.dailyDate ? cfg.dailyDate : undefined;
    const r = useProfile.getState().recordPlay({
      events: progressEvents(played.result), stars, chapter: cfg.chapter, value: played.value, deltaVsStart: played.value - thresholds.start,
      predictionsRight: tutorial ? 0 : chips.filter((c) => c.right).length, confessions: 0, whispers: sess.whispers.length, usedUndo: sess.usedUndo, pro: sess.mode === 'pro',
      dailyDate: daily, dailyRecord: daily ? { value: played.value, stars, grid: dailyGrid(played.result), modifiers: (cfg.modifiers ?? []).map((m) => m.id) } : undefined,
    });
    setRewards(r);
    update(cfg.key, { recorded: true });
    track('quarter_complete', { kind: cfg.kind, key: cfg.key, stars, value: played.value });
  }, [played, sess.recorded, sess.step, sess.prediction, sess.whispers.length, sess.usedUndo, sess.mode, stars, thresholds.start, cfg, tutorial, update]);

  const step = sess.step;
  const locked = !!sess.signed;
  const goStep = (g: GStep) => withViewTransition(() => go(cfg.key, g));

  const onWhisper = useCallback(() => {
    if (!useProfile.getState().spendInsight()) return;
    const w = runWhisper(sc, sess.plan, state);
    sfx('whoosh');
    update(cfg.key, { whispers: [...sess.whispers, w.line] });
    track('whisper', { key: cfg.key });
  }, [sc, sess.plan, sess.whispers, state, update, cfg.key]);

  const p = sess.prediction;
  const predicted = tutorial ? !!p.topBonus : !!(p.topBonus && p.dir && p.gamed);

  let primary: { label: string; onClick: () => void; disabled?: boolean; hint?: string } = { label: '', onClick: () => {} };
  if (step === 'plan') primary = locked ? { label: 'Back to your bets', onClick: () => goStep(sess.maxStep) } : { label: 'Sign the plan', onClick: () => { sfx('stamp'); goStep('predict'); }, hint: tutorial ? COACH.plan : 'Next: three quick bets, then the quarter runs.' };
  else if (step === 'predict') primary = locked ? { label: 'Back', onClick: () => goStep(sess.maxStep) } : { label: 'Run the quarter', disabled: !predicted || busyRun, onClick: () => {
    setBusyRun(true);
    setTimeout(() => { update(cfg.key, { signed: sess.plan }); go(cfg.key, 'run'); setBusyRun(false); track('plan_signed', { key: cfg.key, mode: sess.mode }); }, 10);
  }, hint: predicted ? 'Locked in. The plan is signed when the quarter starts.' : tutorial ? COACH.predict : 'Answer all three to run the quarter.' };
  else if (step === 'run') primary = { label: 'See the results', onClick: () => goStep('reveal'), hint: tutorial ? COACH.run : 'Skip ahead any time.' };
  else if (step === 'reveal') primary = { label: 'Dig in: why did this happen?', onClick: () => goStep('dig'), hint: tutorial ? COACH.reveal : undefined };
  else primary = { label: cfg.kind === 'daily' ? 'Done for today' : tutorial ? 'Finish the tutorial' : 'Finish chapter', onClick: () => { setDone(true); sfx('levelUp'); }, hint: tutorial ? COACH.dig : undefined };

  return (
    <div className={s.game}>
      <header className={s.gameHead}>
        <div>
          <div className="eyebrow">{cfg.eyebrow}</div>
          <h1 className={s.gameTitle}>{cfg.title}</h1>
          <p className={s.hook}>{cfg.hook}</p>
          {cfg.modifiers && <ul className={s.mods}>{cfg.modifiers.map((m) => <li key={m.id}><b>{m.name}.</b> {m.text}</li>)}</ul>}
        </div>
        {!tutorial && step !== 'plan' && !done && <Button variant="text" size="sm" icon="undo" onClick={() => { reset(cfg.key, sc.start); setRewards(null); }}>Start over</Button>}
      </header>
      <StepRail quarter={sc.quarter} of={4} current={STEP_NAME[step]} done={ORDER.slice(0, ORDER.indexOf(sess.maxStep) + 1).map((g) => STEP_NAME[g])}
        onGo={(st) => { const g = NAME_STEP[st]; if (ORDER.indexOf(g) <= ORDER.indexOf(sess.maxStep)) goStep(g); }} />

      <div className={s.stage} style={{ viewTransitionName: 'stage' }}>
        {step === 'plan' && (
          <>
            {locked && <p className={s.readOnly}><Icon name="lock" size={16} /> Signed. This is a read-only view of the plan you ran.</p>}
            <PlanBuilder scenario={sc} plan={locked ? sess.signed! : sess.plan} mode={tutorial ? 'simple' : sess.mode} onMode={(m) => update(cfg.key, { mode: m })}
              onChange={(pl, commit) => setPlan(cfg.key, pl, commit)} onUndo={() => undo(cfg.key)} onRedo={() => redo(cfg.key)} canUndo={sess.past.length > 0} canRedo={sess.future.length > 0}
              whisper={sess.whispers[sess.whispers.length - 1] ?? null} onWhisper={onWhisper} insight={profile.insight} locked={locked} />
          </>
        )}
        {step === 'predict' && <Predict scenario={sc} state={state} value={p} short={tutorial} onChange={(x) => !locked && update(cfg.key, { prediction: { ...p, ...x } })} />}
        {step === 'run' && played && <Office result={played.result} focus={sc.focus} quick={tutorial} onDone={() => update(cfg.key, { maxStep: ORDER.indexOf(sess.maxStep) < ORDER.indexOf('reveal') ? 'reveal' : sess.maxStep })} />}
        {step === 'reveal' && played && <Reveal result={played.result} value={played.value} stars={stars} thresholds={thresholds} prediction={p} rewards={rewards} focus={sc.focus} short={tutorial} />}
        {step === 'dig' && played && <DigIn state={played.next} result={played.result} focus={sc.focus} interviews={sess.interviews} aiOn={aiOn} onInterview={(e) => update(cfg.key, { interviews: [...sess.interviews, e] })} />}
      </div>

      {done && played && (
        <div className={s.doneWrap} role="dialog" aria-modal="true" aria-labelledby="done-h">
          <div className={s.done}>
            <div className="eyebrow">{cfg.kind === 'daily' ? `Daily Desk · ${cfg.dailyDate}` : cfg.eyebrow}</div>
            <h2 id="done-h">{stars === 3 ? 'Three stars. You read the fine print.' : stars > 0 ? 'Better than the plan you were handed.' : 'The desk outplayed the plan. This time.'}</h2>
            <div className={s.stars} aria-label={`${stars} of 3 stars`}>{[1, 2, 3].map((n) => <span key={n} className={`${s.star} ${n <= stars ? s.starOn : ''}`}><Icon name="star" size={36} /></span>)}</div>
            <p className={s.help}>{cfg.kind === 'daily' && cfg.practice ? 'Practice run: today’s score was already recorded.' : tutorial ? 'Lesson: paying for what is easy to count gets you more counting, not more of the thing.' : 'Your best score is saved on this device.'}</p>
            {cfg.kind !== 'tutorial' && <ShareBox kind={cfg.kind === 'daily' ? 'daily' : 'chapter'} id={cfg.kind === 'daily' ? cfg.dailyDate! : String(cfg.chapter)} plan={sess.signed!} value={played.value} stars={stars} result={played.result} />}
            <div className={s.doneActions}>
              {cfg.next && <Button variant="primary" size="lg" iconRight="arrowRight" onClick={() => nav(cfg.next!.to)} autoFocus>{cfg.next.label}</Button>}
              {cfg.kind !== 'daily' && <Button variant="secondary" onClick={() => { reset(cfg.key, sc.start); setRewards(null); setDone(false); }}>Play again</Button>}
              <Link to="/play" className={s.textLink}>Back to the desk</Link>
            </div>
          </div>
        </div>
      )}

      {!done && <PrimaryDock label={primary.label} onClick={primary.onClick} disabled={primary.disabled || (step === 'run' && !played)} hint={primary.hint} />}
    </div>
  );
}
