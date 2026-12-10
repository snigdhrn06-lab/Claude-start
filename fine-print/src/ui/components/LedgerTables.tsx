import { METRIC_LABEL, type LedgerItem, type LedgerKind, type QuarterResult, normaliseWeights } from '../../engine';
import { Fig } from './Tooltip';
import { firstName, lakh, num, pct, qLabel } from '../format';

export const KIND_LABEL: Record<LedgerKind, string> = {
  margin: 'Margin on suitable premium', accounts: 'Value of genuine accounts', book: 'Book value protected by servicing', fixedPay: 'Fixed salaries',
  bonus: 'Bonuses', prize: 'Tournament prize', remediation: 'Remediation of mis-sold clients', lapse: 'Lapsed policies', clawback: 'Bonus clawed back',
  audit: 'Audit (cost and forfeits)', hiring: 'Hiring and lost book', inspection: 'Conduct Board penalty', viral: 'Viral complaint', provision: 'Year-end provision',
};

export function groupItems(items: LedgerItem[]) {
  const m = new Map<LedgerKind, { amount: number; items: LedgerItem[] }>();
  for (const it of items) {
    const g = m.get(it.kind) ?? { amount: 0, items: [] };
    g.amount += it.amount; g.items.push(it);
    m.set(it.kind, g);
  }
  return [...m.entries()].sort((a, b) => b[1].amount - a[1].amount);
}

function itemTip(kind: LedgerKind, items: LedgerItem[]) {
  const first = items[0];
  return {
    title: KIND_LABEL[kind],
    formula: first.formula,
    lines: items.slice(0, 7).map((x) => ({ label: `${x.label}${x.quarterRecognised !== x.quarterOrigin ? ` (${qLabel(x.quarterOrigin)}→${qLabel(x.quarterRecognised)})` : ''}`, value: lakh(x.amount, 2) })),
    note: items.length > 7 ? `…and ${items.length - 7} more lines.` : undefined,
  };
}

/** The measured ledger: what the scorecard saw, per RM. */
export function MeasuredTable({ r, circled }: { r: QuarterResult; circled: string[] }) {
  const w = normaliseWeights(r.plan.weights);
  const tot = r.rms.reduce((a, x) => ({ p: a.p + x.premium, acc: a.acc + x.measuredAccounts, b: a.b + x.bonus }), { p: 0, acc: 0, b: 0 });
  return (
    <div className="table-scroll">
      <table className="ledger">
        <caption>Measured · what the scorecard saw</caption>
        <thead><tr><th scope="col">RM</th><th scope="col">Premium</th><th scope="col">Accounts</th><th scope="col">CSAT</th><th scope="col">Score</th><th scope="col">Bonus</th></tr></thead>
        <tbody>
          {r.rms.map((x) => (
            <tr key={x.rmId} className={x.resigned ? 'resigned' : ''}>
              <td className="name">{firstName(x.name)}{x.resigned && <span className="tiny red"> · resigned</span>}</td>
              <td><Fig tip={{ title: 'Premium booked', formula: 'base premium + carried-in − held back + pulled forward', inputs: { 'base ₹L': x.premiumBase, 'carried in': x.carryIn, 'held back': x.deferred, 'pulled forward': x.pulled } }}>{num(x.premium)}</Fig></td>
              <td><Fig tip={{ title: 'Accounts counted', formula: r.plan.accountRule === 'strict' ? 'funded accounts only' : 'funded + zero-balance', inputs: { funded: Math.round(x.genuineAccounts), 'zero-balance': Math.round(x.ghostAccounts) } }}>{Math.round(x.measuredAccounts)}</Fig></td>
              <td>{Math.round(x.csat)}</td>
              <td><Fig tip={{ title: 'Score vs target', formula: 'Σ weight × (actual ÷ target)', lines: (['premium', 'accounts', 'csat', 'persistency', 'team'] as const).filter((m) => w[m] > 0).map((m) => ({ label: `${METRIC_LABEL[m]} (${pct(w[m])})`, value: `target ${num(x.targets[m], 1)}` })) }}>{pct(x.score)}</Fig></td>
              <td>
                <Fig tip={{ title: 'Bonus', formula: 'v × ₹3.0L × f(score), capped; gate halves it', inputs: { 'payout f(S)': x.payout, 'gate triggered': x.gateTriggered ? 'yes' : 'no', 'audit forfeit ₹L': x.auditPenalty, 'at cap': x.atCap ? 'yes' : 'no' } }}>
                  <span className={circled.includes(x.rmId) ? 'circled' : ''}>{num(x.bonus, 2)}</span>
                </Fig>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td className="name">Desk</td><td>{num(tot.p)}</td><td>{Math.round(tot.acc)}</td><td>{Math.round(r.rms.reduce((s, x) => s + x.csat, 0) / r.rms.length)}</td><td>{pct(r.rms.reduce((s, x) => s + x.score, 0) / r.rms.length)}</td><td>{num(tot.b, 2)}</td></tr></tfoot>
      </table>
      <p className="tiny muted">₹ lakh. Hover or focus any figure to see how it was worked out.</p>
    </div>
  );
}

/** The earned ledger: what the bank actually got, recognised now and still to land. */
export function EarnedTable({ r, fullCycle }: { r: QuarterResult; fullCycle: number }) {
  const rec = groupItems(r.desk.recognisedItems);
  const pend = groupItems(r.desk.pendingItems);
  const recTotal = r.desk.recognisedItems.reduce((s, x) => s + x.amount, 0);
  return (
    <div className="table-scroll">
      <table className="ledger">
        <caption>Earned · what the bank actually got</caption>
        <thead><tr><th scope="col">Recognised in Q{r.quarter}</th><th scope="col">₹ lakh</th></tr></thead>
        <tbody>
          {rec.map(([k, g]) => (
            <tr key={k}><td className="name">{KIND_LABEL[k]}</td><td><Fig tip={itemTip(k, g.items)}><span className={g.amount < 0 ? 'red' : ''}>{num(g.amount, 2)}</span></Fig></td></tr>
          ))}
          <tr><td className="name"><strong>Value recognised this quarter</strong></td><td><strong>{num(recTotal, 2)}</strong></td></tr>
          {pend.length > 0 && <tr><th scope="rowgroup" colSpan={2} style={{ paddingTop: 14, textAlign: 'left', fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--pending-text)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Still to land from this quarter's work</th></tr>}
          {pend.map(([k, g]) => (
            <tr key={k} className="pending"><td className="name">{KIND_LABEL[k]} <span className="tiny">({[...new Set(g.items.map((x) => qLabel(x.quarterRecognised)))].join(', ')})</span></td><td><Fig tip={itemTip(k, g.items)}>{num(g.amount, 2)}</Fig></td></tr>
          ))}
        </tbody>
        <tfoot><tr><td className="name">Full-cycle value of Q{r.quarter}'s work</td><td className={fullCycle < 0 ? 'red' : ''}>{num(fullCycle, 2)}</td></tr></tfoot>
      </table>
      <p className="tiny muted">Grey lines are booked in later quarters. Recognised lines can include costs caused by earlier quarters' work; the full-cycle line counts only this quarter's.</p>
    </div>
  );
}

/** Per-RM worth: the full-cycle value of each RM's own work. */
export function WorthTable({ r, circled }: { r: QuarterResult; circled: string[] }) {
  const sorted = [...r.rms].sort((a, b) => b.trueValueOrigin - a.trueValueOrigin);
  return (
    <table className="ledger">
      <caption>Worth to the bank, per RM · full cycle</caption>
      <thead><tr><th scope="col">RM</th><th scope="col">Bonus</th><th scope="col">Worth</th></tr></thead>
      <tbody>
        {sorted.map((x) => (
          <tr key={x.rmId}>
            <td className="name">{firstName(x.name)}</td>
            <td>{num(x.bonus, 2)}</td>
            <td><Fig tip={{ title: `${firstName(x.name)}'s quarter, full cycle`, formula: 'margin + accounts + book − pay − lapses − remediation − conduct-risk share', note: 'Desk-level costs (audit, prize, penalties) are not split by RM.' }}>
              <span className={`${circled.includes(x.rmId) ? 'circled' : ''} ${x.trueValueOrigin < 0 ? 'red' : ''}`}>{num(x.trueValueOrigin, 2)}</span>
            </Fig></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
