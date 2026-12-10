import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { QuarterResult, Stars, Metric } from '../engine';
import { metricLabel } from '../content/terms';
import { Icon } from '../components/Icon';
import { Term } from '../components/Term';
import { reducedMotion } from '../lib/settings';
import { play } from '../lib/sound';
import { buzz } from '../lib/haptics';
import { CODEX } from '../progress/codex';
import { ACHIEVEMENTS } from '../progress/achievements';
import type { Rewards } from '../progress/profile';
import { Avatar, firstName, stateFor } from './Avatar';
import { lakh, signedLakh, topBonusRm } from './describe';
import type { QPrediction } from './session';
import s from './game.module.css';

export function predictionChips(r: QuarterResult, p: QPrediction, value: number, start: number, short?: boolean) {
  const top = topBonusRm(r);
  const gamedMetric = (r.gamingFlags[0]?.metric ?? 'none') as Metric | 'none';
  const tied = r.rms.filter((x) => Math.abs(x.bonus - top.bonus) < 0.005);
  const actual = tied.length > 1 ? `a tie between ${tied.map((x) => firstName(x.name)).join(' and ')}` : firstName(top.name);
  const chips = [{ q: 'Biggest bonus', you: p.topBonus ? firstName(r.rms.find((x) => x.rmId === p.topBonus)?.name ?? p.topBonus) : '–', actual, right: tied.some((x) => x.rmId === p.topBonus) }];
  if (!short) {
    chips.push({ q: 'Beat the old plan', you: p.dir === 'up' ? 'Yes' : p.dir === 'down' ? 'No' : '–', actual: value > start ? 'Yes' : 'No', right: (p.dir === 'up') === value > start });
    chips.push({ q: 'Gamed measure', you: p.gamed === 'none' ? 'Nothing' : p.gamed ? metricLabel(p.gamed) : '–', actual: gamedMetric === 'none' ? 'Nothing' : metricLabel(gamedMetric), right: p.gamed === gamedMetric || r.gamingFlags.some((f) => f.metric === p.gamed) });
  }
  return chips;
}

/** The split: what the scoreboard paid against what the bank really earned. Hit-stop, then the numbers land. */
export function Reveal({ result, value, stars, thresholds, prediction, rewards, focus, short }: {
  result: QuarterResult; value: number; stars: number; thresholds: Stars; prediction: QPrediction; rewards: Rewards | null; focus?: string[]; short?: boolean;
}) {
  const [phase, setPhase] = useState(reducedMotion() ? 2 : 0);
  useEffect(() => {
    if (phase === 2) return;
    const t1 = setTimeout(() => { setPhase(1); play('stamp'); buzz(12); }, 120); // hit-stop
    const t2 = setTimeout(() => setPhase(2), 900);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [phase]);
  useEffect(() => {
    if (phase !== 2 || stars < 3 || reducedMotion()) return;
    play('star');
    import('canvas-confetti').then((m) => m.default({ particleCount: 90, spread: 70, origin: { y: 0.3 }, colors: ['#FFB21E', '#2EE6A6', '#C3A6FF'], disableForReducedMotion: true })).catch(() => {});
  }, [phase, stars]);

  const rms = [...result.rms].sort((a, b) => ((focus ?? []).includes(b.rmId) ? 1 : 0) - ((focus ?? []).includes(a.rmId) ? 1 : 0) || a.slot - b.slot)
    .filter((r) => !short || !focus || focus.includes(r.rmId));
  const maxB = Math.max(0.5, ...result.rms.map((r) => r.bonus));
  const maxV = Math.max(1, ...result.rms.map((r) => Math.abs(r.trueValueOrigin)));
  const top = topBonusRm(result);
  const worst = [...result.rms].sort((a, b) => a.trueValueOrigin - b.trueValueOrigin)[0];
  const delta = value - thresholds.start;
  const chips = predictionChips(result, prediction, value, thresholds.start, short);
  const pending = result.desk.pendingItems.reduce((a, b) => a + b.amount, 0);
  const headline = worst.bonus >= top.bonus - 0.01 && worst.trueValueOrigin < 0
    ? `${firstName(worst.name)} earned a top bonus and did the least for the bank.`
    : value > thresholds.start ? 'Your plan paid for more of what the bank actually wanted.' : `${firstName(top.name)} topped the scoreboard. The bank paid for it.`;

  return (
    <div className={`${s.reveal} ${phase === 0 ? s.frozen : ''}`}>
      <header className={s.revealHead}>
        <div>
          <div className="eyebrow">Quarter {result.quarter} · the reveal</div>
          <h2 className={s.headline}>{headline}</h2>
        </div>
        <div className={s.score}>
          <div className={s.scoreLabel}><Term id="realProfit" /></div>
          <div className={`num ${s.scoreValue} ${value >= 0 ? 'real' : 'leak'}`}>{lakh(value)}</div>
          <div className={`num ${delta >= 0 ? 'real' : 'leak'}`}>{signedLakh(delta)} vs the plan you were handed</div>
          <div className={s.stars} aria-label={`${stars} of 3 stars`}>
            {[1, 2, 3].map((n) => <span key={n} className={`${s.star} ${n <= stars && phase === 2 ? s.starOn : ''}`} style={{ transitionDelay: `${n * 140}ms` }}><Icon name="star" size={30} /></span>)}
          </div>
          <div className={s.starKey}>Next star at {lakh(stars === 0 ? thresholds.one : stars === 1 ? thresholds.two : thresholds.three)}{stars === 3 ? ' · all three earned' : ''}</div>
        </div>
      </header>

      <div className={s.chipsRow} aria-label="Your predictions">
        {chips.map((c) => (
          <div key={c.q} className={`${s.iou} ${c.right ? s.iouRight : s.iouWrong}`}>
            <Icon name={c.right ? 'check' : 'x'} size={16} strokeWidth={2.5} />
            <span><b>{c.q}.</b> You said {c.you}; it was {c.actual}.</span>
          </div>
        ))}
      </div>

      <div className={s.split}>
        <section className={s.col} aria-labelledby="sb-h">
          <h3 id="sb-h"><Icon name="trophy" size={18} /> What the scoreboard paid</h3>
          {rms.map((r) => (
            <div key={r.rmId} className={s.bar}>
              <Avatar id={r.rmId} name={r.name} size={36} state={phase === 2 ? stateFor(r, { reveal: true }) : 'idle'} />
              <span className={s.barName}>{firstName(r.name)}</span>
              <span className={s.track}><i className={s.fillMoney} style={{ width: phase ? `${(r.bonus / maxB) * 100}%` : 0 }} /></span>
              <span className={`num ${s.barNum}`}>{lakh(r.bonus)}</span>
            </div>
          ))}
        </section>
        <section className={s.col} aria-labelledby="rp-h">
          <h3 id="rp-h"><Icon name="coin" size={18} /> What each RM was really worth</h3>
          {rms.map((r) => (
            <div key={r.rmId} className={s.bar}>
              <span className={s.barName}>{firstName(r.name)}</span>
              <span className={`${s.track} ${s.diverge}`}>
                {(() => { const w = phase ? (Math.abs(r.trueValueOrigin) / maxV) * 50 : 0; return <i className={r.trueValueOrigin >= 0 ? s.fillReal : s.fillLeak} style={{ width: `${w}%`, left: r.trueValueOrigin >= 0 ? '50%' : `${50 - w}%`, transition: 'width 700ms var(--ease-out), left 700ms var(--ease-out)' }} />; })()}
              </span>
              <span className={`num ${s.barNum} ${r.trueValueOrigin >= 0 ? 'real' : 'leak'}`}>{lakh(r.trueValueOrigin)}</span>
              {phase === 2 && <span className={`${s.floatNum} num ${r.trueValueOrigin >= 0 ? 'real' : 'leak'}`} aria-hidden="true">{signedLakh(r.trueValueOrigin)}</span>}
            </div>
          ))}
        </section>
      </div>

      {pending < -0.05 && (
        <p className={s.boomerang}><Icon name="plane" size={18} /> <span><b className="leak num">{lakh(pending)}</b> of complaints, refunds and cancelled policies from this quarter is still in the air. It lands in later quarters. <Term id="stillToCome" /></span></p>
      )}

      {rewards && (
        <div className={s.rewards} role="status">
          <span className={s.xpGain}><Icon name="sparkle" size={18} /> +{rewards.xp} XP</span>
          {rewards.levelAfter > rewards.levelBefore && <span className={s.levelUp}>Level {rewards.levelAfter} · {rewards.title}</span>}
          {rewards.insight > 0 && <span><Icon name="insight" size={16} /> +{rewards.insight} Insight</span>}
          {rewards.achievements.map((id) => { const a = ACHIEVEMENTS.find((x) => x.id === id)!; return <span key={id} className={s.badge}><Icon name="trophy" size={16} /> {a.name}</span>; })}
        </div>
      )}
      {rewards && rewards.codex.length > 0 && (
        <div className={s.discover}>
          {rewards.codex.map((id) => { const c = CODEX.find((x) => x.id === id)!; return (
            <Link key={id} to={`/codex#${id}`} className={s.codexNew}><Icon name={c.icon} size={22} /><span><span className="eyebrow">New Codex card</span><b>{c.name}</b><span className={s.help}>{c.plain}</span></span></Link>
          ); })}
        </div>
      )}
    </div>
  );
}
