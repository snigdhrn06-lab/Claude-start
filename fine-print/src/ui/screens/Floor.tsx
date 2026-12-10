import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { WEEKS } from '../../engine';
import { useStore } from '../../state/store';
import { generateChatter } from '../../ai/client';
import { Monogram } from '../components/Monogram';
import { ActionLegend } from '../components/AllocationBar';
import { ACT_ORDER, fillFor } from '../components/Patterns';
import { firstName, lakh } from '../format';
import { EASE_OUT, usePrefersReducedMotion } from '../motion';

const WEEK_MS = 900;

export function Floor() {
  const game = useStore((s) => s.game);
  const q = useStore((s) => s.plans.length);
  const chatter = useStore((s) => s.chatter[q]);
  const setChatter = useStore((s) => s.setChatter);
  const finishFloor = useStore((s) => s.finishFloor);
  const ai = useStore((s) => s.ai);
  const reduced = usePrefersReducedMotion();
  const res = game.results[q - 1];
  const [week, setWeek] = useState(reduced ? WEEKS : 0);
  const [playing, setPlaying] = useState(!reduced);
  const timer = useRef<number | null>(null);

  // Generate chatter once per quarter (AI if available, otherwise scripted).
  useEffect(() => {
    if (!res || chatter || !ai.checked) return;
    let live = true;
    generateChatter(game, res, ai.available).then((lines) => { if (live) setChatter(q, lines); });
    return () => { live = false; };
  }, [res, chatter, ai.checked, ai.available, game, q, setChatter]);

  useEffect(() => {
    if (!playing) return;
    if (week >= WEEKS) { setPlaying(false); return; }
    timer.current = window.setTimeout(() => setWeek((w) => w + 1), WEEK_MS);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [playing, week]);

  const maxWeekly = useMemo(() => Math.max(0.01, ...(res?.rms.flatMap((r) => r.weekly) ?? [1])), [res]);
  if (!res) return null;

  const cum = (arr: number[]) => arr.slice(0, week).reduce((a, b) => a + b, 0);
  const deskPremium = res.rms.reduce((s, r) => s + cum(r.weekly), 0);
  const deskAccounts = res.desk.measuredAccounts * (week / WEEKS);
  const events = res.events.filter((e) => e.week <= week);
  const lines = (chatter ?? []).filter((l) => l.week <= week);
  const done = week >= WEEKS;

  return (
    <div className="floor">
      <div className="screen-head">
        <div>
          <div className="kicker">Quarter {q} · On the floor</div>
          <h2>Thirteen weeks under your plan</h2>
        </div>
        <div className="btn-row no-print">
          {!reduced && !done && <button className="btn" onClick={() => setPlaying((p) => !p)} aria-pressed={!playing}>{playing ? 'Pause' : 'Play'}</button>}
          {!reduced && done && <button className="btn" onClick={() => { setWeek(0); setPlaying(true); }}>Replay</button>}
          <button className={`btn ${done ? 'primary' : ''}`} onClick={finishFloor}>{done ? 'See the results' : 'Skip to results'}</button>
        </div>
      </div>

      <div className="floor-top">
        <div aria-live="polite" className="week-ticker">Week {Math.max(1, week)} <span className="muted small">of 13</span></div>
        <div className="tickers">
          <div className="ticker"><div className="tiny muted">Premium booked</div><div className="v">{lakh(deskPremium)}</div></div>
          <div className="ticker"><div className="tiny muted">Accounts opened</div><div className="v">{Math.round(deskAccounts)}</div></div>
          <div className="ticker"><div className="tiny muted">Complaints</div><div className="v">{Math.round(res.desk.complaints * (week / WEEKS))}</div></div>
        </div>
      </div>
      {reduced && (
        <div className="slider-row" style={{ gridTemplateColumns: '80px 1fr 60px' }}>
          <label htmlFor="wk">Week</label>
          <input id="wk" type="range" min={0} max={WEEKS} value={week} onChange={(e) => setWeek(Number(e.target.value))} aria-valuetext={`Week ${week} of 13`} />
          <output>{week}</output>
        </div>
      )}

      <AnimatePresence>
        {events.map((e, i) => (
          <motion.div key={`${e.type}${i}`} className="event-line" role="status" initial={reduced ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }}>
            Week {e.week}: {e.headline}
          </motion.div>
        ))}
      </AnimatePresence>

      <div className="lanes" role="list" aria-label="RMs on the floor">
        {res.rms.map((r) => {
          const say = lines.filter((l) => l.rmId === r.rmId).at(-1);
          const total = 10;
          return (
            <div className="lane" role="listitem" key={r.rmId} aria-label={`${r.name}: ${lakh(cum(r.weekly))} booked by week ${week}`}>
              <div className="who"><Monogram name={r.name} size={30} />{firstName(r.name)}</div>
              <div className="weeks" aria-hidden="true">
                {r.weekly.map((wv, wi) => {
                  const h = Math.max(0.25, wv / maxWeekly);
                  const rush = r.timing === 1 && wi >= 11;
                  const held = r.timing === -1 && wi >= 10;
                  let y = 0;
                  return (
                    <div key={wi} className={`wk ${wi < week ? '' : 'future'}`} style={{ outline: rush ? '2px solid var(--audit-red)' : held ? '1px dashed var(--ink-2)' : undefined, outlineOffset: -2 }}>
                      <svg viewBox="0 0 10 100" preserveAspectRatio="none" width="100%" height="100%">
                        {ACT_ORDER.map((k) => {
                          const hh = (r.allocation[k] / total) * 100 * h;
                          const el = hh > 0 ? <rect key={k} x={0} y={100 - y - hh} width={10} height={hh} fill={fillFor(k)} /> : null;
                          y += hh;
                          return el;
                        })}
                      </svg>
                    </div>
                  );
                })}
              </div>
              <div className="mono small" style={{ textAlign: 'right' }}>{lakh(cum(r.weekly))}</div>
              {say && <div className="say">“{say.text}” <span className={`label-chip ${say.source}`}>{say.source === 'ai' ? 'AI' : 'Scripted'}</span></div>}
            </div>
          );
        })}
      </div>
      <ActionLegend />
      <p className="tiny muted">Each column is a week. Its height is that week's premium; its layers show how the RM spent their time. A red outline marks a quarter-end rush; a dashed outline marks business being held back.</p>
    </div>
  );
}
