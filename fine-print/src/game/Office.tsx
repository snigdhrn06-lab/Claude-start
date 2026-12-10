import { useEffect, useMemo, useRef, useState } from 'react';
import { REASONS, WEEKS, type QuarterResult } from '../engine';
import { Icon, type IconName } from '../components/Icon';
import { useReducedMotion } from '../lib/settings';
import { play } from '../lib/sound';
import { Avatar, firstName, stateFor, rmColor } from './Avatar';
import { lakh } from './describe';
import s from './game.module.css';

type Kind = 'coin' | 'ghost' | 'plane' | 'heart' | 'coffee';
const KIND_ICON: Record<Kind, IconName> = { coin: 'coin', ghost: 'ghost', plane: 'plane', heart: 'heart', coffee: 'coffee' };
interface Particle { id: number; rm: string; kind: Kind; x: number }

/** Deterministic emission: an activity with n of 10 effort units fires in n of every 10 weeks. */
function emits(units: number, week: number, offset: number) { return units > 0 && ((week * units + offset) % 10) < units; }

/** Thirteen weeks on the desk. Every particle is driven by what the engine says each RM did. */
export function Office({ result, focus, onDone, quick }: { result: QuarterResult; focus?: string[]; onDone: () => void; quick?: boolean }) {
  const reduced = useReducedMotion();
  const [week, setWeek] = useState(reduced ? WEEKS : 0);
  const [parts, setParts] = useState<Particle[]>([]);
  const seq = useRef(0);
  const ordered = useMemo(() => {
    const f = focus ?? [];
    return [...result.rms].sort((a, b) => (f.includes(b.rmId) ? 1 : 0) - (f.includes(a.rmId) ? 1 : 0) || a.slot - b.slot);
  }, [result, focus]);
  const resignWeek = useMemo(() => Object.fromEntries(result.events.filter((e) => e.type === 'resignation').map((e) => [(e as { rmId: string }).rmId, e.week])), [result]);
  const inspection = result.events.find((e) => e.type === 'inspection');

  useEffect(() => {
    if (week >= WEEKS) { onDone(); return; }
    const t = setTimeout(() => {
      const w = week + 1;
      const born: Particle[] = [];
      ordered.forEach((rm, i) => {
        const a = rm.allocation;
        const list: [Kind, number][] = [['coin', a.ADV + a.ACQ + a.REF], ['ghost', a.GHOST], ['plane', a.PUSH], ['heart', a.SERV], ['coffee', a.COAST]];
        list.forEach(([k, n], j) => { if (emits(n, w, i * 3 + j)) born.push({ id: ++seq.current, rm: rm.rmId, kind: k, x: 20 + ((seq.current * 37) % 60) }); });
      });
      if (born.some((p) => p.kind === 'coin') && w % 3 === 0) play('coin');
      if (born.some((p) => p.kind === 'ghost') && w % 4 === 0) play('ghost');
      setParts((ps) => [...ps.filter((p) => seq.current - p.id < 60), ...born]);
      setWeek(w);
    }, quick ? 260 : 420);
    return () => clearTimeout(t);
  }, [week, ordered, onDone, quick]);

  const f = week / WEEKS;
  const d = result.desk;
  const totals = [
    { icon: 'coin' as const, label: 'Sales', value: lakh(d.premium * f), cls: 'money' },
    { icon: 'ghost' as const, label: 'Ghost accounts', value: String(Math.round(d.ghostAccounts * f)), cls: '' },
    { icon: 'plane' as const, label: 'Mis-sold', value: lakh(d.unsuitable * f), cls: 'leak' },
    { icon: 'heart' as const, label: 'Service hours', value: String(Math.round(d.serv * 50 * f)), cls: 'real' },
  ];
  return (
    <div className={s.office}>
      <div className={s.week} aria-live="off">
        <span className="num">Week {week} <span className="muted">of {WEEKS}</span></span>
        <div className={s.weekBar} role="progressbar" aria-label="Quarter progress" aria-valuemin={0} aria-valuemax={WEEKS} aria-valuenow={week}><i style={{ width: `${f * 100}%` }} /></div>
      </div>
      <div className={s.totals}>
        {totals.map((t) => <div key={t.label} className={s.total}><Icon name={t.icon} size={18} /><span className={`num ${t.cls}`}>{t.value}</span><span className={s.totalLabel}>{t.label}</span></div>)}
      </div>
      {inspection && week >= inspection.week && <div className={s.banner} role="status"><Icon name="shield" size={18} /> {inspection.headline}</div>}
      {result.events.filter((e) => e.type === 'resignation' && week >= e.week).map((e) => <div key={e.week} className={`${s.banner} ${s.bannerLeak}`} role="status"><Icon name="box" size={18} /> {e.headline}</div>)}
      <div className={s.floor}>
        {ordered.map((rm) => {
          const big = !!focus?.includes(rm.rmId);
          const gone = resignWeek[rm.rmId] !== undefined && week >= resignWeek[rm.rmId];
          const open = rm.reasons.find((c) => REASONS[c].disclosure === 'open');
          return (
            <div key={rm.rmId} className={`${s.deskCell} ${big ? s.big : ''}`} style={{ ['--c' as string]: rmColor(rm.rmId) }}>
              <div className={s.particles} aria-hidden="true">
                {!reduced && parts.filter((p) => p.rm === rm.rmId).map((p) => <span key={p.id} className={`${s.particle} ${s[p.kind]}`} style={{ left: `${p.x}%` }}><Icon name={KIND_ICON[p.kind]} size={big ? 20 : 16} /></span>)}
              </div>
              {big && open && week >= 6 && week <= 11 && <div className={s.bubble}>{REASONS[open].title}</div>}
              <Avatar id={rm.rmId} name={rm.name} size={big ? 96 : 64} state={gone ? 'packing' : stateFor(rm)} />
              <div className={s.deskTop} />
              <div className={s.deskName}>{firstName(rm.name)}</div>
              <div className={s.tally}>
                {rm.allocation.GHOST > 0 && <span title="Ghost accounts"><Icon name="ghost" size={14} />{Math.round(rm.ghostAccounts * f)}</span>}
                {rm.allocation.PUSH > 0 && <span className="leak" title="Mis-sold"><Icon name="plane" size={14} />{(rm.unsuitable * f).toFixed(1)}</span>}
                {rm.allocation.COAST > 2 && <span title="Coasting"><Icon name="coffee" size={14} /></span>}
              </div>
            </div>
          );
        })}
      </div>
      <p className={s.legend}><Icon name="coin" size={14} /> genuine sales · <Icon name="ghost" size={14} /> ghost accounts · <Icon name="plane" size={14} /> mis-selling (these fly back as complaints) · <Icon name="heart" size={14} /> service · <Icon name="coffee" size={14} /> coasting</p>
    </div>
  );
}
