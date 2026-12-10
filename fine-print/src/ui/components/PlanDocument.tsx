import { useId } from 'react';
import { metricLabel } from '../../content/terms';
import { CLAUSE_OPENS, normaliseWeights, sanitisePlan, type Metric, type Plan } from '../../engine';
import { auditLabel, capLabel, lakh, pct } from '../format';
import { planCosts } from '../derive';

const WEIGHT_METRICS: { m: Metric; opens: number; help: string }[] = [
  { m: 'premium', opens: 1, help: 'New premium sold, against target.' },
  { m: 'accounts', opens: 1, help: 'New accounts opened, against target.' },
  { m: 'csat', opens: 1, help: 'Customer satisfaction survey score.' },
  { m: 'persistency', opens: 2, help: 'Share of policies still in force (reported a quarter late).' },
  { m: 'team', opens: 2, help: 'Desk-wide premium, shared equally.' },
];

interface Props { plan: Plan; onChange?: (p: Plan) => void; quarter: number; prev?: Plan | null; allOpen?: boolean; idPrefix?: string }

function Seg<T extends string | number | boolean>({ label, value, options, onChange, disabled }: { label: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={o.v === value} disabled={disabled} onClick={() => onChange(o.v)}
          onKeyDown={(e) => {
            const i = options.findIndex((x) => x.v === value);
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); onChange(options[(i + 1) % options.length].v); }
            if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); onChange(options[(i - 1 + options.length) % options.length].v); }
          }}
          tabIndex={o.v === value ? 0 : -1}
        >{o.label}</button>
      ))}
    </div>
  );
}

export function WeightBar({ plan }: { plan: Plan }) {
  const w = normaliseWeights(plan.weights);
  const live = WEIGHT_METRICS.filter(({ m }) => w[m] > 0);
  if (!live.length) return <div className="weightbar" aria-label="No weights: no variable pay"><span style={{ flexGrow: 1, background: 'var(--paper-2)', color: 'var(--ink-2)' }}>no measures</span></div>;
  return (
    <div className="weightbar" role="img" aria-label={`Score weights: ${live.map(({ m }) => `${metricLabel(m)} ${pct(w[m])}`).join(', ')}`}>
      {live.map(({ m }) => <span key={m} className={`w-${m}`} style={{ flexGrow: w[m] }}>{w[m] >= 0.12 ? `${metricLabel(m)} ${pct(w[m])}` : pct(w[m])}</span>)}
    </div>
  );
}

interface ClauseCtx { open: (k: string) => boolean; changed: (k: keyof Plan) => boolean; idPrefix: string; uid: string; ro: boolean }

function Clause({ ctx, n, k, title, help, children, proj, opensKey }: { ctx: ClauseCtx; n: number; k: keyof Plan; title: string; help: string; children: React.ReactNode; proj?: React.ReactNode; opensKey?: string }) {
  const isOpen = ctx.open(opensKey ?? k);
  const hid = `${ctx.idPrefix}-${ctx.uid}-c${n}`;
  return (
    <section className={`clause ${isOpen ? '' : 'locked'} ${ctx.changed(k) ? 'changed' : ''}`} aria-labelledby={hid}>
      <div className="clause-no" aria-hidden="true">§{n}</div>
      <div>
        <h3 id={hid}>{title} {!isOpen && <span className="lock">· opens in Q{CLAUSE_OPENS[opensKey ?? k]}</span>}</h3>
        <p className="help">{help}</p>
        <fieldset disabled={ctx.ro || !isOpen} style={{ border: 0, padding: 0, margin: 0 }}>{children}</fieldset>
        {proj && isOpen && <div className="proj">{proj}</div>}
      </div>
    </section>
  );
}

export function PlanDocument({ plan, onChange, quarter, prev, allOpen, idPrefix = 'plan' }: Props) {
  const uid = useId();
  const ro = !onChange;
  const open = (key: string) => allOpen || quarter >= (CLAUSE_OPENS[key] ?? 1);
  const set = (patch: Partial<Plan>) => onChange?.({ ...plan, ...patch });
  // Sliders hold raw points (0–100 each); the score uses them rescaled to 100%.
  const points = (): Record<Metric, number> => {
    const tot = WEIGHT_METRICS.reduce((a, { m }) => a + (plan.weights[m] ?? 0), 0);
    const f = tot > 0 && tot <= 1.0001 ? 100 : 1;
    return Object.fromEntries(WEIGHT_METRICS.map(({ m }) => [m, Math.round((plan.weights[m] ?? 0) * f)])) as Record<Metric, number>;
  };
  const setW = (m: Metric, v: number) => {
    const next: Plan['weights'] = {};
    const pts = { ...points(), [m]: v };
    for (const k of Object.keys(pts) as Metric[]) if (pts[k] > 0) next[k] = pts[k];
    set({ weights: next });
  };
  const s = sanitisePlan(plan);
  const p = prev ? sanitisePlan(prev) : null;
  const changed = (k: keyof Plan) => !!p && JSON.stringify(p[k]) !== JSON.stringify(s[k]);
  const costs = planCosts(plan);
  const w = normaliseWeights(plan.weights);

  const ctx: ClauseCtx = { open, changed, idPrefix, uid, ro };

  return (
    <div className="plan-doc">
      <Clause ctx={ctx} n={1} k="variableShare" title="Bonus share of pay" help="How much of each RM's ₹3.0L quarterly target pay depends on the score. The rest is fixed salary."
        proj={<>Fixed pay {lakh(costs.fixed)} · bonus pool at 100% of target {lakh(costs.atTarget)} · at the cap {lakh(costs.atCap)}</>}>
        <div className="slider-row">
          <label htmlFor={`${uid}-v`}>Bonus share</label>
          <input id={`${uid}-v`} type="range" min={0} max={60} step={5} value={Math.round(plan.variableShare * 100)}
            aria-valuetext={`${Math.round(plan.variableShare * 100)} percent variable`}
            onChange={(e) => set({ variableShare: Number(e.target.value) / 100 })} />
          <output htmlFor={`${uid}-v`}>{Math.round(plan.variableShare * 100)}%</output>
        </div>
      </Clause>

      <Clause ctx={ctx} n={2} k="weights" title="What the score measures" help="Each measure is scored against the RM's target. Weights are rescaled to add up to 100%. Leave every weight at zero and there is no variable pay.">
        <WeightBar plan={plan} />
        {WEIGHT_METRICS.map(({ m, opens, help }) => {
          const ok = allOpen || quarter >= opens;
          return (
            <div className="slider-row" key={m} title={help}>
              <label htmlFor={`${uid}-w-${m}`}>{metricLabel(m)}{!ok && <span className="tiny pending-text"> (Q{opens})</span>}</label>
              <input id={`${uid}-w-${m}`} type="range" min={0} max={100} step={5} value={Math.min(100, points()[m])} disabled={!ok}
                aria-valuetext={`${metricLabel(m)}: ${points()[m]} points, ${Math.round(w[m] * 100)} percent of the score`}
                onChange={(e) => setW(m, Number(e.target.value))} />
              <output>{pct(w[m])}</output>
            </div>
          );
        })}
      </Clause>

      <Clause ctx={ctx} n={3} k="curve" title="How the bonus pays out" help="How the score turns into pay.">
        <Seg label="Payout curve" value={plan.curve} onChange={(v) => set({ curve: v })}
          options={[{ v: 'linear', label: 'Linear' }, { v: 'cliff', label: 'Cliff at 90%' }, { v: 'accelerator', label: 'Accelerator' }]} />
      </Clause>

      <Clause ctx={ctx} n={4} k="cap" title="Cap" help="The most the payout can reach, as a share of target bonus."
        proj={<>Maximum bonus per RM {lakh(plan.variableShare * 3 * Math.min(plan.cap, 3), 2)}</>}>
        <Seg label="Cap" value={plan.cap} onChange={(v) => set({ cap: v })}
          options={[{ v: 1.25, label: '125%' }, { v: 1.5, label: '150%' }, { v: 2, label: '200%' }, { v: 3, label: 'No cap' }]} />
      </Clause>

      <Clause ctx={ctx} n={5} k="accountRule" title="Account rule" help="Strict: only accounts funded with ₹25,000 within 30 days count. Off: every opened account counts.">
        <Seg label="Account rule" value={plan.accountRule} onChange={(v) => set({ accountRule: v })} options={[{ v: 'off', label: 'Any account counts' }, { v: 'strict', label: 'Funded only' }]} />
      </Clause>

      <Clause ctx={ctx} n={6} k="complaintGate" title="Complaint rule" help="If an RM's complaints exceed 3% of their new policies, half their bonus is withheld.">
        <label className="toggle"><input type="checkbox" checked={plan.complaintGate} onChange={(e) => set({ complaintGate: e.target.checked })} /> Halve the bonus for too many complaints</label>
      </Clause>

      <Clause ctx={ctx} n={7} k="clawback" title="Take-back rule" help="Bonus earned on policies that later lapse is recovered two quarters on. RMs discount money taken back later."
        proj={<>Recovered from RMs; no running cost to the bank.</>}>
        <Seg label="Clawback" value={plan.clawback} onChange={(v) => set({ clawback: v })} options={[{ v: 0, label: 'None' }, { v: 0.5, label: '50%' }, { v: 1, label: '100%' }]} />
      </Clause>

      <Clause ctx={ctx} n={8} k="audit" title="Audits" help="Compliance samples files each quarter. Bonus on ghost accounts and mis-sold premium it finds is forfeited."
        proj={<>Audit cost {lakh(costs.audit)} a quarter{plan.audit > 0 ? ` (${auditLabel[plan.audit]})` : ''}</>}>
        <Seg label="Audit intensity" value={plan.audit} onChange={(v) => set({ audit: v })}
          options={[{ v: 0, label: 'None' }, { v: 0.25, label: 'Light' }, { v: 0.5, label: 'Standard' }, { v: 1, label: 'Forensic' }]} />
      </Clause>

      <Clause ctx={ctx} n={9} k="ratchet" title="Rising targets" help="Beating a target raises next quarter's premium and accounts targets by this share of the excess.">
        <Seg label="Ratchet" value={plan.ratchet} onChange={(v) => set({ ratchet: v })} options={[{ v: 0, label: 'None' }, { v: 0.5, label: '50%' }, { v: 1, label: '100%' }]} />
      </Clause>

      <Clause ctx={ctx} n={10} k="tournament" title="Top-performer prize" help="The highest score each quarter wins an extra ₹0.5L."
        proj={<>Prize cost {lakh(costs.prize)} a quarter</>}>
        <label className="toggle"><input type="checkbox" checked={plan.tournament} onChange={(e) => set({ tournament: e.target.checked })} /> Award a prize to the top scorer</label>
      </Clause>
      {ro && <p className="tiny muted">Cap shown: {capLabel(s.cap)}.</p>}
    </div>
  );
}
