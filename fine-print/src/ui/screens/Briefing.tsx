import { PERSONAS } from '../../engine';
import { useStore } from '../../state/store';
import { Monogram } from '../components/Monogram';
import { AllocationBar, ActionLegend } from '../components/AllocationBar';
import { lakh, num } from '../format';

export function Briefing() {
  const game = useStore((s) => s.game);
  const goTo = useStore((s) => s.goTo);
  const b = game.baseline;
  return (
    <article className="sheet letter">
      <div className="letterhead"><span>Kaveri Bank · Office of the Zonal Head</span><span>Bengaluru · Q0 review</span></div>
      <div className="kicker">Your brief</div>
      <h2>Welcome to the desk.</h2>
      <p className="lede">The old bonus plan paid on sales alone. Head office wants a new one: grow the business, open accounts, and keep customers happy. You have a quarter at a time to get it right.</p>
      <p className="prose">
        Last quarter the desk sold <strong className="mono">{lakh(b.premium)}</strong> in sales, opened <strong className="mono">{Math.round(b.measuredAccounts)}</strong> accounts and
        kept customers happy at a score of <strong className="mono">{num(b.csat, 0)}</strong>. Each RM has ten units of effort a quarter (about 50 working hours each) and will spend them however your plan makes worthwhile.
      </p>
      <h4 style={{ marginTop: 'var(--s3)' }}>How a typical RM spent last quarter</h4>
      <AllocationBar a={b.allocation} height={22} label="Typical Q0 split" />
      <div style={{ marginTop: 8 }}><ActionLegend /></div>

      <h3 style={{ marginTop: 'var(--s4)' }}>Your team</h3>
      <div className="roster">
        {PERSONAS.map((p) => {
          const r = b.perRM.find((x) => x.rmId === p.id);
          return (
            <div key={p.id}>
              <Monogram name={p.name} size={40} />
              <div>
                <strong>{p.name}</strong>
                <div className="tiny muted">{p.tenure} years at Kaveri · Q0 sales {r ? lakh(r.premium) : '–'}</div>
                <div className="small" style={{ fontStyle: 'italic', marginTop: 4 }}>“{p.note}”</div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="tiny muted" style={{ marginTop: 8 }}>Notes from the previous regional head.</p>

      <h3 style={{ marginTop: 'var(--s4)' }}>Each quarter</h3>
      <ol className="prose">
        <li><strong>Write the plan.</strong> More clauses open as the year goes on.</li>
        <li><strong>Predict</strong> who earns most, whether the bank does better, and what gets gamed.</li>
        <li><strong>Watch the floor</strong> for thirteen weeks.</li>
        <li><strong>Read two ledgers:</strong> the scoreboard, and the real profit. Some costs arrive quarters later.</li>
        <li><strong>Investigate.</strong> Interview your RMs. They tell you more when you bring evidence.</li>
      </ol>
      <p className="prose">After Q3 the Banking Conduct Board inspects the desk. After Q4 the year closes and every pending cost is booked.</p>
      <p className="prose"><strong>You are judged on real profit to the bank over the full year</strong>, not on the scoreboard.</p>
      <div className="btn-row" style={{ marginTop: 'var(--s3)' }}>
        <button className="btn primary" onClick={() => goTo('plan', 0)}>Open the plan desk</button>
      </div>
    </article>
  );
}
