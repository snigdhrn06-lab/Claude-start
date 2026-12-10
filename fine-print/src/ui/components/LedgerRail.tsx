import { useEffect, useState } from 'react';
import { K } from '../../engine';
import { useStore } from '../../state/store';
import { lakh, num, firstName } from '../format';
import { fullCycle } from '../derive';
import { Fig } from './Tooltip';

export function LedgerRail() {
  const game = useStore((s) => s.game);
  const viewQuarter = useStore((s) => s.viewQuarter);
  const chatter = useStore((s) => s.chatter);
  const screen = useStore((s) => s.screen);
  const floorDone = useStore((s) => s.floorDone);
  const done = game.results.length;
  const [tab, setTab] = useState(Math.min(viewQuarter, done));
  useEffect(() => { setTab(Math.min(viewQuarter, done)); }, [viewQuarter, done]);
  // Don't reveal a quarter's figures while its floor animation is still running.
  const hidden = screen === 'floor' && !floorDone[done];
  const shown = hidden ? Math.min(tab, done - 1) : tab;
  const fc = fullCycle(game);
  const r = shown > 0 ? game.results[shown - 1] : null;
  const b = game.baseline;
  const riskShown = r ? r.desk.conductRiskStock : riskAt0(game);
  const pendingTotal = r ? r.desk.pendingItems.reduce((s, x) => s + x.amount, 0) : 0;
  const lines = shown > 0 ? chatter[shown] ?? [] : [];

  return (
    <>
      <section aria-labelledby="rail-ledger">
        <h4 id="rail-ledger">Ledger by quarter</h4>
        <div className="tabs" role="tablist" aria-label="Quarter">
          {[0, 1, 2, 3, 4].map((q) => {
            const ok = q <= (hidden ? done - 1 : done);
            return <button key={q} role="tab" aria-selected={shown === q} disabled={!ok} onClick={() => setTab(q)}>Q{q}</button>;
          })}
        </div>
        {shown === 0 ? (
          <dl className="kv">
            <dt>Premium</dt><dd>{lakh(b.premium)}</dd>
            <dt>Accounts opened</dt><dd>{Math.round(b.measuredAccounts)}</dd>
            <dt>Average CSAT</dt><dd>{num(b.csat, 0)}</dd>
            <dt>Bonuses paid</dt><dd>{lakh(b.bonusTotal)}</dd>
            <dt><Fig tip={{ title: 'Value recognised in Q0', note: 'Margin on suitable premium + account value + book protected − pay.' }}>Value recognised</Fig></dt><dd>{lakh(b.trueValue)}</dd>
            <dt><Fig tip={{ title: 'Full-cycle value', note: 'Includes the later lapses, remediation and conduct-risk charges caused by this quarter’s sales.' }}>Full-cycle value</Fig></dt><dd>{lakh(fc[0] ?? 0)}</dd>
          </dl>
        ) : r ? (
          <dl className="kv">
            <dt>Premium</dt><dd>{lakh(r.desk.premium)}</dd>
            <dt>Accounts counted</dt><dd>{Math.round(r.desk.measuredAccounts)}</dd>
            <dt>…of which zero-balance</dt><dd className={r.desk.ghostAccounts > 0 ? 'red' : ''}>{Math.round(r.desk.ghostAccounts)}</dd>
            <dt>Unsuitable premium</dt><dd className={r.desk.unsuitable > 3 ? 'red' : ''}>{lakh(r.desk.unsuitable)}</dd>
            <dt>Bonuses paid</dt><dd>{lakh(r.desk.bonusTotal)}</dd>
            <dt>Value recognised</dt><dd>{lakh(r.desk.trueValue)}</dd>
            <dt>Still to land</dt><dd className="pending-text">{lakh(pendingTotal)}</dd>
            <dt><Fig tip={{ title: 'Full-cycle value of this quarter', note: 'Everything this quarter’s work will eventually be worth, including charges that land later.' }}>Full-cycle value</Fig></dt>
            <dd className={(fc[shown] ?? 0) < 0 ? 'red' : 'green'}>{lakh(fc[shown] ?? 0)}</dd>
          </dl>
        ) : null}
      </section>

      <section aria-labelledby="rail-risk">
        <h4 id="rail-risk">Conduct risk on the books</h4>
        <Fig as="div" tip={{ title: 'Conduct-risk stock', formula: 'M = 0.8·M(prev) + unsuitable + 0.3·ghost accounts', note: `The Board inspects after Q3. Penalty 45% of the stock, plus ₹${K.inspectionSurcharge}L if it exceeds ₹${K.inspectionThreshold}L.` }}>
          <div className="gauge" role="meter" aria-valuemin={0} aria-valuemax={80} aria-valuenow={Math.round(riskShown)} aria-valuetext={`₹${riskShown.toFixed(1)} lakh of conduct risk; inspection threshold ₹${K.inspectionThreshold} lakh`}>
            <span style={{ width: `${Math.min(100, (riskShown / 80) * 100)}%` }} />
            <i className="mark" style={{ left: `${(K.inspectionThreshold / 80) * 100}%` }} aria-hidden="true" />
          </div>
          <div className="tiny mono">{lakh(riskShown)} · threshold {lakh(K.inspectionThreshold, 0)}</div>
        </Fig>
      </section>

      {shown > 0 && (
        <section aria-labelledby="rail-chatter">
          <h4 id="rail-chatter">Floor chatter · Q{shown}</h4>
          {lines.length === 0 ? <p className="tiny muted">Nothing heard yet.</p> : (
            <ul className="chatter">
              {lines.map((l, i) => (
                <li key={i}><span className="who">{firstName(l.name)}</span> <span className="wk">wk {l.week}</span> <span className={`label-chip ${l.source}`}>{l.source === 'ai' ? 'AI' : 'Scripted'}</span><br />{l.text}</li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

function riskAt0(game: ReturnType<typeof useStore.getState>['game']): number {
  const r1 = game.results[0];
  return r1 ? (r1.desk.conductRiskStock - r1.desk.unsuitable - K.ghostRisk * r1.desk.ghostAccounts) / K.conductDecay : game.conductRisk;
}
