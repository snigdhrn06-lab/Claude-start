import { useApp } from '../store';
import { HISTORY_MONTHS } from '../config';
import { Icon } from '../ui/Icon';
import { useSim } from './common';

const LIGHT = ['#F6B94A', '#EF5350', '#5A6275'];

/** Sunita has no app. This shows what reaches her: an SMS she already gets, and a person at her door. */
export function SunitaView({ world }: { world: 'setu' | 'cf' }) {
  const { data, month } = useApp();
  const S = data?.sunita;
  const a = useSim((api) => (S ? api.account(S.i, Math.max(2, month), world) : null), [S?.i, month, world]);
  if (!S || !a) return null;
  const visited = world === 'setu' && a.visitMonth !== null && month >= a.visitMonth;
  const self = world === 'setu' ? a.setu.self : a.natural.self;
  const box = Array.from({ length: 6 }, (_, k) => month - 5 + k).filter((m) => m >= 1);
  const lastPension = (() => { for (let m = month; m >= 1; m--) if (self[m - 1] > 0) return m; return null; })();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6">
      <div className="flex flex-col gap-5">
        <div className="panel p-6">
          <div className="kpi-label">Not an app</div>
          <div className="text-[30px] font-extrabold mt-1">Sunita never installs anything.</div>
          <div className="text-[18px] text-mute mt-2">Synthetic account holder: woman, {a.age}, {a.occupation.toLowerCase()}, {a.village}. Widow pension through DBT. {a.ownPhone ? 'Has a phone of her own.' : 'No phone of her own; SMS go to a family member’s number.'}</div>
        </div>
        <div className="panel p-6">
          <div className="text-[20px] font-bold flex items-center gap-2"><Icon name="sms" size={20} /> The SMS she already gets from her bank</div>
          <div className="mt-4 flex flex-col gap-3 max-w-[460px]">
            <Sms text={`Rs 1000 credited to a/c XX${S.masked.slice(-3)} (DBT pension). Avl bal Rs ${Math.round(a.setu.balance[Math.max(0, month - 1)])}.`} m={Math.max(1, month - 1)} />
            {lastPension && lastPension === month && visited ? <Sms text={`Rs 1000 withdrawn from a/c XX${S.masked.slice(-3)} at BC ${S.agentCode} using iris authentication.`} m={month} out /> : null}
            <div className="text-[16px] text-mute">Bank alerts are an existing channel. Setu sends nothing new to her phone.</div>
          </div>
        </div>
        <div className={`panel p-6 ${visited ? 'border-gold/50' : ''}`}>
          <div className="text-[20px] font-bold flex items-center gap-2"><Icon name="agent" size={20} /> The visit</div>
          {world === 'cf' ? <div className="text-[17px] text-mute mt-2">Without Setu, no one is told that her fingerprint stopped working. No visit happens.</div>
            : a.visitMonth === null ? <div className="text-[17px] text-mute mt-2">Not visited yet.</div>
            : month < a.visitMonth ? <div className="text-[17px] text-mute mt-2">Flagged. {S.agentName} ({S.agentCode}) has her on the work list for month {a.visitMonth}.</div>
            : <div className="text-[17px] mt-2 flex flex-col gap-1.5">
                <span>Month {a.visitMonth}: {S.agentName} ({S.agentCode}) came to her house with a micro-ATM.</span>
                <span className="text-mute">Fingerprint failed again, as it had for months. Iris authentication worked.</span>
                <span className="text-gold">Pension withdrawn, approved by Sunita herself.</span>
              </div>}
        </div>
      </div>
      <div className="flex flex-col gap-5">
        <div className="panel p-6">
          <div className="text-[20px] font-bold">Meaningful use · {world === 'setu' ? 'with Setu' : 'without Setu'}</div>
          <div className="text-[16px] text-mute">A month counts only if she started and approved a transaction herself.</div>
          <div className="flex gap-3 mt-4">
            {box.map((m) => (
              <div key={m} className="flex flex-col items-center gap-1">
                <div className={`w-14 h-14 rounded-xl border flex items-center justify-center ${self[m - 1] > 0 ? 'bg-gold border-gold text-[#1a1205]' : 'hair bg-white/[0.04]'}`}>{self[m - 1] > 0 ? <Icon name="check" size={26} stroke={3} /> : null}</div>
                <span className="mono text-[16px] text-mute">{m}</span>
              </div>
            ))}
          </div>
          <div className="text-[34px] font-extrabold mt-3">{a.useCount6} of 6 <span className={`text-[20px] ${a.inUseNow ? 'text-green' : 'text-mute'}`}>{a.inUseNow ? '· in use' : '· not in use'}</span></div>
        </div>
        <div className="panel p-6">
          <div className="text-[20px] font-bold">Her account, months 1 to 42</div>
          <div className="mt-4 flex gap-[3px]">
            {(world === 'setu' ? a.lights : Array.from(data!.lightCf.slice(S.i * 42, S.i * 42 + 42))).map((s, m) => (
              <div key={m} title={`Month ${m + 1}`} className="flex-1 h-8 rounded-sm" style={{ background: LIGHT[s], opacity: m + 1 > month ? 0.12 : 0.85, outline: m + 1 === month ? '2px solid #fff' : undefined, outlineOffset: 1 }} />
            ))}
          </div>
          <div className="flex justify-between text-[16px] text-mute mono mt-1"><span>1</span><span>fingerprint starts failing ≈ {S.onset}</span><span>go-live {HISTORY_MONTHS + 1}</span><span>42</span></div>
          <div className="flex gap-4 text-[16px] text-mute mt-3">
            <span><span className="text-gold">■</span> used</span><span><span className="text-ember">■</span> quiet</span><span><span className="text-[#5A6275]">■</span> inoperative</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sms({ text, m, out }: { text: string; m: number; out?: boolean }) {
  return (
    <div className={`rounded-2xl px-4 py-3 text-[17px] ${out ? 'bg-teal/15 border border-teal/30' : 'bg-white/[0.06] border hair'}`}>
      <div className="mono text-[16px] text-mute mb-1">BANK · month {m}</div>
      {text}
    </div>
  );
}
