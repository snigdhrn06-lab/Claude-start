import { useEffect } from 'react';
import { K } from '../../engine';
import { useStore } from '../../state/store';
import { inspectionMemo } from '../../ai/client';
import { Stamp } from '../components/Stamp';
import { Fig } from '../components/Tooltip';
import { lakh } from '../format';

export function Inspection() {
  const st = useStore();
  const r = st.game.results[2];
  const insp = r?.desk.inspection;
  const memo = st.memo;
  const pendingKey = 'memo';
  useEffect(() => {
    if (!r || !insp || memo || !st.ai.checked || useStore.getState().pending[pendingKey]) return;
    st.setPending(pendingKey, true);
    inspectionMemo(r, st.ai.available).then((m) => { st.setMemo(m); st.setPending(pendingKey, false); });
  }, [r, insp, memo, st]);
  if (!r || !insp) return <p>The inspection happens after Q3.</p>;
  const total = insp.penalty + insp.surcharge;
  return (
    <div>
      <div className="screen-head">
        <div><div className="kicker">After Q3 · Banking Conduct Board</div><h2>The inspection</h2></div>
      </div>
      <article className="sheet memo" aria-labelledby="memo-h">
        <div className="letterhead"><span>Banking Conduct Board · Supervisory memo</span><span>Ref. BCB/BLR/2026/Q3</span></div>
        <Stamp red>Penalty {lakh(total, 2)}</Stamp>
        <h3 id="memo-h">To the Regional Head, Kaveri Bank wealth desk</h3>
        <div className="memo-body" aria-live="polite">{memo ? memo.text : <span className="muted">The Board is drafting its memo…</span>}</div>
        {memo && <p style={{ marginTop: 12 }}><span className={`label-chip ${memo.source}`}>{memo.source === 'ai' ? 'AI' : 'Scripted'}</span> <span className="tiny muted">Figures below come from the engine.</span></p>}
      </article>
      <section className="sheet" style={{ maxWidth: 720 }} aria-labelledby="fig-h">
        <h4 id="fig-h">The Board's figures</h4>
        <dl className="kv">
          <dt>Conduct risk on the books</dt><dd>{lakh(insp.conductRiskStock)}</dd>
          <dt><Fig tip={{ title: 'Base penalty', formula: `${K.inspectionRate} × conduct-risk stock`, inputs: { stock: insp.conductRiskStock } }}>Base penalty</Fig></dt><dd className="red">{lakh(insp.penalty, 2)}</dd>
          <dt><Fig tip={{ title: 'Surcharge', note: `Applies when the stock exceeds ₹${K.inspectionThreshold}L.` }}>Surcharge</Fig></dt><dd className="red">{lakh(insp.surcharge, 2)}</dd>
          <dt>Zero-balance accounts found</dt><dd>{insp.ghostFound}</dd>
          <dt>Mis-sold premium found</dt><dd>{lakh(insp.misSoldFound, 0)}</dd>
          <dt>Your audit intensity at the time</dt><dd>{insp.auditIntensityUsed}</dd>
        </dl>
        <p className="small" style={{ marginTop: 12 }}>
          Every sale that did not fit the client, and every empty account, added to this stock in the quarter it was made. The penalty is charged back to those quarters in the full-cycle ledger,
          which is why their value fell before the Board ever arrived. The Board's findings are now on file: you can attach them in interviews.
        </p>
      </section>
      <div className="btn-row" style={{ marginTop: 'var(--s3)' }}>
        <button className="btn" onClick={() => st.goTo('investigate', 3)}>Interview with the findings</button>
        <button className="btn primary" onClick={st.nextFromResults}>Plan Q4</button>
      </div>
    </div>
  );
}
