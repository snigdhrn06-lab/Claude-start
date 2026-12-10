import { useEffect, useMemo } from 'react';
import { METRICS, REFERENCE_PLANS, referencePlanFor, type ClauseKey, type Metric, type Plan, type Scenario } from '../engine';
import { metricLabel, TERMS, METRIC_TERM, type TermId } from '../content/terms';
import { Term } from '../components/Term';
import { Segmented } from '../components/Segmented';
import { Switch } from '../components/Switch';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { WeightPie } from './WeightPie';
import { planSentence } from './describe';
import s from './game.module.css';

const METRIC_COLOR: Record<Metric, string> = { premium: 'var(--money)', accounts: 'var(--ghost)', csat: 'var(--real)', persistency: 'var(--ai)', team: 'var(--xp)' };
export { METRIC_COLOR };

type Opt<T> = { value: T; label: string };
const PRO: { key: ClauseKey; term: TermId; opts: Opt<unknown>[]; desc: string }[] = [
  { key: 'curve', term: 'curve', desc: 'How a score against target becomes bonus.', opts: [{ value: 'linear', label: 'Straight line' }, { value: 'cliff', label: 'Cliff at 90%' }, { value: 'accelerator', label: 'Accelerator' }] },
  { key: 'cap', term: 'cap', desc: 'The most anyone can earn, as a share of target bonus.', opts: [{ value: 1.25, label: '125%' }, { value: 1.5, label: '150%' }, { value: 2, label: '200%' }, { value: 3, label: 'No cap' }] },
  { key: 'accountRule', term: 'accountRule', desc: 'Which new accounts count.', opts: [{ value: 'off', label: 'All accounts' }, { value: 'strict', label: 'Funded only' }] },
  { key: 'clawback', term: 'takeBack', desc: 'Take back bonus on sales that go bad.', opts: [{ value: 0, label: 'None' }, { value: 0.5, label: 'Half' }, { value: 1, label: 'All' }] },
  { key: 'audit', term: 'audits', desc: 'Compliance checks files. Costs money, finds fakes.', opts: [{ value: 0, label: 'None' }, { value: 0.25, label: 'Light' }, { value: 0.5, label: 'Standard' }, { value: 1, label: 'Forensic' }] },
  { key: 'ratchet', term: 'risingTargets', desc: 'Beat target and next quarter’s target rises.', opts: [{ value: 0, label: 'Off' }, { value: 0.5, label: 'Half' }, { value: 1, label: 'Full' }] },
];
const TOGGLES: { key: ClauseKey; term: TermId; desc: string }[] = [
  { key: 'complaintGate', term: 'complaintRule', desc: 'Too many complaints and the bonus is zero.' },
  { key: 'tournament', term: 'prize', desc: 'A ₹0.5L prize for the best score on the desk.' },
];

export function PlanBuilder({ scenario, plan, mode, onMode, onChange, onUndo, onRedo, canUndo, canRedo, whisper, onWhisper, insight, locked }: {
  scenario: Scenario; plan: Plan; mode: 'simple' | 'pro'; onMode: (m: 'simple' | 'pro') => void;
  onChange: (p: Plan, commit?: boolean) => void; onUndo: () => void; onRedo: () => void; canUndo: boolean; canRedo: boolean;
  whisper: string | null; onWhisper: () => void; insight: number; locked: boolean;
}) {
  const open = (k: ClauseKey) => scenario.open.includes(k) && !locked;
  const metrics = METRICS.filter((m) => scenario.metrics.includes(m));
  const points = useMemo(() => {
    const total = metrics.reduce((a, m) => a + (plan.weights[m] ?? 0), 0) || 1;
    return Object.fromEntries(metrics.map((m) => [m, Math.round(((plan.weights[m] ?? 0) / total) * 100)])) as Record<Metric, number>;
  }, [plan.weights, metrics]);
  const pro = scenario.open.filter((k) => k !== 'weights' && k !== 'variableShare');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
      if ((e.target as HTMLElement).closest('input[type="text"], textarea')) return;
      e.preventDefault();
      if (e.shiftKey) onRedo(); else onUndo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onUndo, onRedo]);

  const setW = (m: Metric, v: number, commit: boolean) => onChange({ ...plan, weights: { ...points, [m]: v } }, commit);
  const set = (k: ClauseKey, v: unknown) => onChange({ ...plan, [k]: v } as Plan, true);
  const presets: { label: string; plan: Plan }[] = [
    { label: 'The plan you were handed', plan: scenario.start },
    { label: 'Balanced', plan: { ...referencePlanFor(scenario), weights: Object.fromEntries(metrics.map((m) => [m, 1])) } },
    { label: 'Sales sprint', plan: { ...REFERENCE_PLANS.statusQuo, variableShare: 0.6, weights: { premium: 1 }, cap: 3 } },
  ];

  const split = metrics.length === 2 && !open('variableShare') && pro.length === 0;
  return (
    <div className={s.builder}>
      <div className={s.builderMain}>
        <div className={s.toolbar}>
          {pro.length > 0 && <Segmented label="Plan builder mode" value={mode} onChange={(v) => onMode(v)} options={[{ v: 'simple' as const, label: 'Simple' }, { v: 'pro' as const, label: `Pro · ${pro.length} clauses` }]} />}
          <div className={s.undo}>
            <Button variant="text" size="sm" icon="undo" onClick={onUndo} disabled={!canUndo || locked} aria-label="Undo (Ctrl+Z)">Undo</Button>
            <Button variant="text" size="sm" icon="redo" onClick={onRedo} disabled={!canRedo || locked} aria-label="Redo (Ctrl+Shift+Z)">Redo</Button>
          </div>
        </div>

        {open('variableShare') && (
          <section className={s.clause}>
            <label className={s.clauseHead} htmlFor="v-share"><Term id="bonusShare" /><span className="num">{Math.round(plan.variableShare * 100)}%</span></label>
            <input id="v-share" className={s.range} type="range" min={0} max={60} step={5} value={Math.round(plan.variableShare * 100)}
              onChange={(e) => onChange({ ...plan, variableShare: Number(e.target.value) / 100 }, false)}
              onPointerUp={() => onChange(plan, true)} onKeyUp={() => onChange(plan, true)} style={{ ['--p' as string]: `${(plan.variableShare / 0.6) * 100}%` }} />
            <p className={s.help}>{plan.variableShare === 0 ? 'Salary only. Nobody has a reason to game anything, or to push.' : `₹${(plan.variableShare * 3).toFixed(1)}L of each RM’s ₹3.0L quarterly pay depends on results.`}</p>
          </section>
        )}

        {split ? (
          <section className={s.clause}>
            <div className={s.clauseHead}><span>What the bonus pays for</span></div>
            <div className={s.splitEnds}>
              <span className={s.splitEnd} style={{ color: 'var(--money-ink)' }}><Icon name="coin" size={18} /> {metricLabel(metrics[0])} <b className="num">{points[metrics[0]]}%</b></span>
              <span className={s.splitEnd} style={{ color: 'var(--text)' }}><b className="num">{points[metrics[1]]}%</b> {metricLabel(metrics[1])} <Icon name="ghost" size={18} /></span>
            </div>
            <input aria-label={`Share of bonus paid for ${metricLabel(metrics[1])}`} aria-valuetext={`${points[metrics[1]]}% ${metricLabel(metrics[1])}, ${points[metrics[0]]}% ${metricLabel(metrics[0])}`} className={`${s.range} ${s.splitRange}`} type="range" min={0} max={100} step={10}
              value={points[metrics[1]]} disabled={locked}
              onChange={(e) => onChange({ ...plan, weights: { [metrics[0]]: 100 - Number(e.target.value), [metrics[1]]: Number(e.target.value) } }, false)}
              onPointerUp={() => onChange(plan, true)} onKeyUp={() => onChange(plan, true)} />
          </section>
        ) : open('weights') && (
          <section className={s.clause}>
            <div className={s.clauseHead}><span>What the bonus pays for</span><span className="muted">{metrics.length} measures</span></div>
            <div className={s.weights}>
              <WeightPie points={points} />
              <div className={s.wList}>
                {metrics.map((m) => (
                  <label key={m} className={s.wRow}>
                    <span className={s.wName}><i style={{ background: METRIC_COLOR[m] }} /><Term id={METRIC_TERM[m]} /></span>
                    <input className={s.range} type="range" min={0} max={100} step={5} value={points[m]} aria-label={`Weight on ${metricLabel(m)}`}
                      onChange={(e) => setW(m, Number(e.target.value), false)} onPointerUp={() => onChange(plan, true)} onKeyUp={() => onChange(plan, true)}
                      style={{ ['--p' as string]: `${points[m]}%`, ['--fill' as string]: METRIC_COLOR[m] }} />
                    <b className="num">{points[m]}%</b>
                  </label>
                ))}
              </div>
            </div>
          </section>
        )}

        {mode === 'pro' && pro.length > 0 && (
          <div className={s.cards}>
            {PRO.filter((c) => open(c.key)).map((c) => (
              <article key={c.key} className={s.policy}>
                <h4><Term id={c.term} /></h4>
                <p className={s.help}>{c.desc}</p>
                <Segmented label={TERMS[c.term].label} value={String((plan as unknown as Record<string, unknown>)[c.key])} onChange={(v) => set(c.key, c.opts.find((o) => String(o.value) === v)!.value)}
                  options={c.opts.map((o) => ({ v: String(o.value), label: o.label }))} />
              </article>
            ))}
            {TOGGLES.filter((c) => open(c.key)).map((c) => (
              <article key={c.key} className={s.policy}>
                <h4><Term id={c.term} /></h4>
                <p className={s.help}>{c.desc}</p>
                <Switch label={TERMS[c.term].label} checked={!!(plan as unknown as Record<string, unknown>)[c.key]} onChange={(on) => set(c.key, on)} />
              </article>
            ))}
          </div>
        )}
        {mode === 'simple' && pro.length > 0 && <button type="button" className={s.more} onClick={() => onMode('pro')}>{pro.length} more clauses in Pro mode <Icon name="arrowRight" size={16} /></button>}
      </div>

      <aside className={s.side}>
        <div className={s.doc} aria-live="polite">
          <div className="eyebrow">Your plan, in plain words</div>
          <p>{planSentence(plan, scenario)}</p>
        </div>
        {!split && (
          <div className={s.presets}>
            <div className="eyebrow">Start from</div>
            {presets.map((p) => <button key={p.label} type="button" className={s.preset} disabled={locked} onClick={() => onChange(p.plan, true)}>{p.label}</button>)}
          </div>
        )}
        <div className={s.whisper}>
          <div className={s.whisperHead}><Icon name="coffee" size={18} /><span>Water cooler</span><span className={s.tokens} title="Insight tokens are earned with stars. Never sold."><Icon name="insight" size={14} /> {insight}</span></div>
          {whisper ? <p className="voice">“{whisper}”</p> : <p className={s.help}>Spend 1 Insight token to hear what the desk is saying about this draft. The gossip comes from the real simulation.</p>}
          <Button variant="secondary" size="sm" onClick={onWhisper} disabled={insight <= 0 || locked}>{whisper ? 'Listen again' : 'Listen in'} · 1 Insight</Button>
        </div>
      </aside>
    </div>
  );
}
