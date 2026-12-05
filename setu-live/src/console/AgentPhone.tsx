import { useState } from 'react';
import { useApp } from '../store';
import { HISTORY_MONTHS } from '../config';
import { CAUSE_COLORS } from '../judge/palette';
import { CAUSES, CAUSE_LABEL } from '../sim/assumptions';
import { CAUSE_ICONS } from '../ui/iconPaths';
import { Icon } from '../ui/Icon';
import { RailBadge, Seg, fmt, sim, useSim } from './common';

// TODO(native speaker review): every Hindi string below was written by the team for the demo and
// must be checked by a native Hindi speaker before the finals, ideally someone who has worked as a BC.
const T = {
  en: { title: 'Setu work list', visits: 'Visits this month', fix: 'Suggested fix', rail: 'Runs on', consent: 'Only with her consent', explain: 'Explain, ask, and only then act.', resolved: 'Resolved', notResolved: 'Not resolved', notHome: 'Not at home', declined: 'She declined', earnings: 'Earnings this month', base: 'Commission (estimate)', bonus: 'Setu bonus released', pending: 'Pending, waiting for 3 of 6', held: 'Held for back-check', outcome: 'Outcome', empty: 'No Setu visits for this agent this month.', gone: 'This agent has stopped working. Their accounts route to an SHG or another agent.' },
  hi: { title: 'सेतु कार्य सूची', visits: 'इस महीने की विज़िट', fix: 'सुझाया गया उपाय', rail: 'किस पर चलता है', consent: 'केवल उनकी सहमति से', explain: 'पहले समझाएँ, पूछें, फिर करें।', resolved: 'हल हो गया', notResolved: 'हल नहीं हुआ', notHome: 'घर पर नहीं', declined: 'उन्होंने मना किया', earnings: 'इस महीने की कमाई', base: 'कमीशन (अनुमान)', bonus: 'सेतु बोनस जारी', pending: 'बाकी, 6 में से 3 का इंतज़ार', held: 'जाँच के लिए रोका गया', outcome: 'नतीजा', empty: 'इस महीने इस एजेंट के लिए कोई सेतु विज़िट नहीं।', gone: 'यह एजेंट अब काम नहीं करता। खाते SHG या दूसरे एजेंट को जाते हैं।' },
};

export function AgentPhone() {
  const { data, month, focusAgent, focusAccount, set } = useApp();
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [open, setOpen] = useState<number | null>(focusAccount);
  const [bump, setBump] = useState(0);
  const agentId = focusAgent ?? data?.sunita.agentId ?? 0;
  const m = Math.max(HISTORY_MONTHS + 1, month);
  const v = useSim((api) => api.agentView(agentId, m), [agentId, m, bump]);
  const t = T[lang];
  const hi = lang === 'hi';
  const record = async (i: number, outcome: string) => { await (await sim()).recordOutcome(agentId, i, outcome); setBump((b) => b + 1); };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-8 items-start">
      <div className="flex flex-col gap-4 pt-4">
        <div className="text-[28px] font-extrabold">A work list inside the agent's existing BC device or app.</div>
        <div className="text-[18px] text-mute max-w-[520px]">Not a new app. Setu adds one screen to the banking correspondent software the agent already uses for AePS and micro-ATM transactions. The list is capped by what one agent can do in a month.</div>
        <label className="flex items-center gap-3 text-[16px]">
          <span className="text-mute">Agent</span>
          <select value={agentId} onChange={(e) => set({ focusAgent: Number(e.target.value) })} className="rounded-xl border hair bg-ink-800 px-3 py-1.5 text-[16px]">
            {v?.agents.map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}{a.id === data?.sunita.agentId ? ' (Sunita’s agent)' : ''}</option>)}
          </select>
        </label>
        <Seg value={lang} onChange={setLang} options={[{ v: 'en', label: 'English' }, { v: 'hi', label: <span className="deva">हिन्दी</span> }]} />
        <div className="text-[16px] text-mute">Hindi text: draft, awaiting native speaker review.</div>
      </div>

      {/* phone */}
      <div className="relative w-[390px] h-[844px] rounded-[52px] border-[3px] border-white/20 bg-[#0A0F20] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center px-8 pt-4 text-[16px]"><span className="font-semibold">9:41</span><span className="mono text-mute text-[16px]">BC app</span></div>
        <div className={`px-6 pt-3 ${hi ? 'deva' : ''}`}>
          <div className="text-[26px] font-extrabold">{t.title}</div>
          <div className="text-[16px] text-mute font-sans">{v ? `${v.name} · ${v.code} · month ${m}` : ''}</div>
          {v && (
            <>
              <div className="flex justify-between text-[16px] mt-3"><span>{t.visits}</span><span className="mono">{v.load} / {v.capacity}</span></div>
              <div className="h-2 rounded bg-white/10 mt-1 overflow-hidden"><div className="h-full bg-teal" style={{ width: `${Math.min(100, (v.load / v.capacity) * 100)}%` }} /></div>
            </>
          )}
        </div>
        <div className="flex-1 overflow-auto px-4 py-3 flex flex-col gap-2">
          {v?.gone ? <div className={`text-[16px] text-ember p-3 ${hi ? 'deva' : ''}`}>{t.gone}</div> : null}
          {v && v.visits.length === 0 && !v.gone ? <div className={`text-[16px] text-mute p-3 ${hi ? 'deva' : ''}`}>{t.empty}</div> : null}
          {v?.visits.map((x) => {
            const isS = x.i === data?.sunita.i;
            const op = open === x.i;
            return (
              <div key={x.i} className={`rounded-2xl border px-3 py-2.5 ${isS ? 'border-gold/70 bg-gold/10' : 'hair bg-white/[0.03]'}`}>
                <button className="w-full flex items-center gap-3 text-left" onClick={() => setOpen(op ? null : x.i)}>
                  <span style={{ color: CAUSE_COLORS[x.cause] }}><Icon name={CAUSE_ICONS[x.cause]} size={24} /></span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[16px] font-semibold">{isS ? 'Sunita (synthetic)' : <span className="mono">{x.masked}</span>}</span>
                    <span className={`block text-[16px] text-mute truncate ${hi ? 'deva' : ''}`}>{x.village} · {hi ? x.hindiCause : CAUSE_LABEL[CAUSES[x.cause]]}</span>
                  </span>
                  <span className={`text-[16px] ${x.outcome === 'Resolved' ? 'text-green' : x.outcome === 'Pending' ? 'text-mute' : 'text-ember'}`}>{x.outcome === 'Resolved' ? '✓' : x.outcome === 'Pending' ? '' : '•'}</span>
                </button>
                {op && (
                  <div className={`mt-2 flex flex-col gap-2 ${hi ? 'deva' : ''}`}>
                    <div className="text-[16px] text-mute">{t.fix}</div>
                    <div className="text-[16px] font-sans">{x.fix}</div>
                    <div className="text-[16px] text-mute">{t.rail}</div>
                    <RailBadge rail={x.rail} />
                    {x.consent ? <div className="text-[16px] text-gold">{t.consent}</div> : null}
                    <div className="text-[16px] text-mute italic">{t.explain}</div>
                    <div className="text-[16px] text-mute">{t.outcome}: <span className="text-paper font-sans">{x.outcome}</span></div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([['Resolved', t.resolved], ['Not resolved', t.notResolved], ['Not at home', t.notHome], ['Declined', t.declined]] as const).map(([k, lab]) => (
                        <button key={k} className={`btn justify-center text-[16px] py-1.5 ${x.outcome === k ? 'btn-teal' : ''}`} onClick={() => record(x.i, k)}>{lab}</button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className={`panel p-5 mt-4 ${hi ? 'deva' : ''}`}>
        <div className="text-[20px] font-bold">{t.earnings}</div>
        {v && (
          <div className="mt-3 flex flex-col gap-2.5 text-[17px] font-sans">
            <Row label={t.base} value={`₹${fmt(v.earnings.baseEstimate)}`} hi={hi} />
            <Row label={t.bonus} value={`₹${fmt(v.earnings.released)} · ${v.earnings.releasedCount}`} tone="text-gold" hi={hi} />
            <Row label={t.pending} value={`₹${fmt(v.earnings.pending)} · ${v.earnings.pendingCount}`} hi={hi} />
            <Row label={t.held} value={`₹${fmt(v.earnings.held)}`} tone={v.earnings.held ? 'text-ember' : ''} hi={hi} />
          </div>
        )}
        <div className="text-[16px] text-mute mt-4 font-sans">₹100 per account, paid only after the account holder makes her own transactions in 3 of 6 months. Random 5% back-checks; many tiny same-day transactions hold the payout. Commission estimate assumes ₹15 per transaction on 40% of volume (team assumption).</div>
        {v?.gaming ? <div className="text-[16px] text-ember mt-3 font-sans">This synthetic agent is one of two set up to game the bonus, to show the hold working.</div> : null}
      </div>
    </div>
  );
}

function Row({ label, value, tone = '', hi }: { label: string; value: string; tone?: string; hi: boolean }) {
  return <div className="flex justify-between gap-4"><span className={`text-mute ${hi ? 'deva' : ''}`}>{label}</span><span className={`mono ${tone}`}>{value}</span></div>;
}
