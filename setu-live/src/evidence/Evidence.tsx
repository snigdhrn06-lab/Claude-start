import { motion } from 'framer-motion';
import { FACT_LIST } from '../data/facts';
import { ASSUMPTIONS } from '../sim/assumptions';
import { TESTS } from '../sim/model';
import { useApp } from '../store';
import { useSim } from '../console/common';

const STATUS: Record<string, { label: string; cls: string }> = {
  verified: { label: 'Verified', cls: 'text-green border-green/40' },
  'team-calculation': { label: 'Team calculation', cls: 'text-gold border-gold/40' },
  'to-verify': { label: '◆ To verify', cls: 'text-ember border-ember/50' },
};

const TEST_TEXT: Record<string, string> = {
  auc: 'Pick one account that later went quiet and one that did not. ROC-AUC is the chance the model gave the quiet one the higher score. 0.5 is a coin toss, 1.0 is perfect. We ask for at least 0.80.',
  f2: 'At the chosen threshold, F2 combines how many quiet accounts we catch (recall) with how many flags are right (precision), counting recall twice as much, because missing Sunita costs more than one extra visit.',
  ece: 'If the model says 30% for a group of accounts, about 30% of them should go quiet. Calibration error is the average gap between what it says and what happens. Under 0.03 means its numbers can be read as chances.',
  fair: 'Of the women who go quiet, what share does it catch, compared with men? The ratio must stay between 0.9 and 1.1, so the system does not quietly serve men better.',
  cause: 'Among quiet accounts with a known reason, how often is the likely cause right? At least 70%, because the fix depends on it: the right fix works most of the time, the wrong one almost never does.',
};

const NOT = [
  'Not a new app for citizens. Sunita installs nothing; the agent sees one extra screen in the BC software they already use.',
  'Not real data. Every account, village, agent and name is synthetic, generated from seed 159. The district outline is invented, not a real map.',
  'Not a result. Model scores here are computed on synthetic data to show how the five tests work. They say nothing about how Setu would score on real bank data.',
  'Not a forecast. National numbers come from the team\'s calculations in the facts table, not from this simulation.',
  'Not a replacement for consent. Overdrafts are offered only with consent; "doesn\'t need it" accounts are left alone.',
  'Not connected to anything. The demo runs offline; no bank, NPCI or UIDAI system is called.',
];

const GLOSSARY: [string, string][] = [
  ['Jan Dhan (PMJDY)', 'The national scheme, since 2014, that opened basic bank accounts for people who had none.'],
  ['Inoperative', 'An account with no customer-initiated transaction for 24 months. Credits from the government do not count.'],
  ['Quiet', 'Here: no transaction she started herself for 4 to 23 months. Not yet inoperative, still reachable.'],
  ['Meaningful use (3 of 6)', 'At least one self-initiated transaction in 3 of the last 6 months. The outcome Setu is paid and judged on.'],
  ['DBT', 'Direct Benefit Transfer: pensions, scholarships and subsidies paid straight into the account.'],
  ['AePS', 'Aadhaar Enabled Payment System: withdraw cash at an agent with Aadhaar plus fingerprint or iris.'],
  ['BC / banking agent', 'Business correspondent: a local person who runs a micro-ATM or AePS device for a bank.'],
  ['SHG sakhi', 'A trained member of a women\'s self-help group who helps other members with banking.'],
  ['NPCI mapper', 'The registry that decides which bank account receives Aadhaar-based payments. Re-seeding moves it.'],
  ['SLBC', 'State Level Bankers\' Committee: where banks in a state report and are held to account.'],
  ['NAAG', 'Net Active Account Growth: accounts in use now minus accounts in use at go-live.'],
  ['k-anonymity (k = 10)', 'No village × cause group smaller than 10 accounts leaves the bank, so no one can be singled out.'],
  ['Counterfactual', 'The same district, same seed, with Setu switched off. The difference is what Setu did, in the simulation.'],
  ['MDE', 'Minimum detectable effect: the smallest true improvement the pilot could reliably detect.'],
  ['ICC', 'Intra-cluster correlation: how alike accounts in one agent area are. Higher ICC means a bigger pilot is needed.'],
];

export function Evidence() {
  const data = useApp((s) => s.data);
  const tiers = useSim((api) => api.tierResults(), []);
  const toVerify = FACT_LIST.filter((f) => f.status === 'to-verify');
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 overflow-auto px-10 py-8">
      <div className="max-w-[1400px] flex flex-col gap-8">
        <div>
          <div className="text-[34px] font-extrabold pr-[340px]">Evidence</div>
          <div className="text-[18px] text-mute mt-1">Where every number comes from. Real-world numbers live only in the facts table below. Everything else is simulated and labelled so.</div>
        </div>

        <section className="panel p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[24px] font-bold">Facts</h2>
            <div className="text-[16px] text-mute">{FACT_LIST.length} facts · {toVerify.length} marked ◆ to verify before the finals</div>
          </div>
          <table className="tbl mt-3">
            <thead><tr><th style={{ width: '50%' }}>Fact</th><th>Source</th><th>Status</th></tr></thead>
            <tbody>
              {FACT_LIST.map((f) => (
                <tr key={f.id}>
                  <td>{f.display}<div className="mono text-[16px] text-mute">{f.id}</div></td>
                  <td className="text-mute">{f.source}</td>
                  <td><span className={`inline-block rounded-full border px-2.5 py-0.5 text-[16px] whitespace-nowrap ${STATUS[f.status].cls}`}>{STATUS[f.status].label}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="panel p-6">
          <h2 className="text-[24px] font-bold">The five tests, explained</h2>
          <div className="text-[16px] text-mute mt-1">Computed on synthetic data, shows how the five tests work, not a result.</div>
          <div className="grid grid-cols-1 gap-4 mt-4">
            {TESTS.map((t) => (
              <div key={t.id} className="grid grid-cols-[260px_minmax(0,1fr)_340px] gap-5 items-start border-t hair pt-4">
                <div><div className="text-[19px] font-bold">{t.name}</div><div className="mono text-[16px] text-gold">{t.rule}</div></div>
                <div className="text-[17px] leading-relaxed">{TEST_TEXT[t.id]}</div>
                <div className="flex flex-col gap-1">
                  {(tiers ?? []).map((r) => (
                    <div key={r.tier} className="flex justify-between text-[16px] mono">
                      <span className="text-mute">Tier {r.tier}</span>
                      <span className={t.pass(r) ? 'text-green' : 'text-ember'}>{t.pass(r) ? '✓' : '✕'} {t.value(r)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="text-[16px] text-mute mt-4">Risk label: no self-initiated transaction in the next 12 months, among accounts not yet inoperative. Trained on month 12, tested on month 24 with outcomes from months 25 to 36. Threshold {data?.threshold.toFixed(2)} chosen by best F2 on a validation split.</div>
        </section>

        <section className="panel p-6">
          <h2 className="text-[24px] font-bold">Simulation assumptions</h2>
          <div className="text-[16px] text-mute mt-1">The team's labelled guesses that drive the synthetic district. Change the seed or scale in Settings; change these in src/sim/assumptions.ts.</div>
          <table className="tbl mt-3">
            <thead><tr><th>Assumption</th><th>Value</th></tr></thead>
            <tbody>
              {Object.entries(ASSUMPTIONS).map(([k, a]) => (
                <tr key={k}>
                  <td>{a.text}<div className="mono text-[16px] text-mute">{k}</div></td>
                  <td className="mono whitespace-nowrap">{fmtVal(a.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="grid grid-cols-2 gap-8">
          <section className="panel p-6">
            <h2 className="text-[24px] font-bold">What this demo is not</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {NOT.map((n) => <li key={n} className="text-[17px] leading-relaxed flex gap-3"><span className="text-ember mt-0.5">✕</span><span>{n}</span></li>)}
            </ul>
          </section>
          <section className="panel p-6">
            <h2 className="text-[24px] font-bold">Glossary</h2>
            <dl className="mt-3 flex flex-col gap-2.5">
              {GLOSSARY.map(([t, d]) => <div key={t}><dt className="text-[17px] font-semibold text-gold-soft">{t}</dt><dd className="text-[16px] text-mute">{d}</dd></div>)}
            </dl>
          </section>
        </div>
      </div>
    </motion.div>
  );
}

function fmtVal(v: unknown): string {
  if (typeof v === 'number') return v < 1 && v > 0 ? `${+(v * 100).toFixed(1)}%` : String(v);
  if (Array.isArray(v)) return v.join(' to ');
  if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k} ${Math.round((x as number) * 100)}%`).join(', ');
  return String(v);
}
