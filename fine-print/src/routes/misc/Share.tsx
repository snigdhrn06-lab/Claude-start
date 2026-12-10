import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CHAPTERS, dailyScenario, playScenario, starThresholds, starsFor } from '../../engine';
import { decodeShare } from '../../game/share';
import { planSentence, lakh } from '../../game/describe';
import { PageHead } from '../../components/Page';
import { Icon } from '../../components/Icon';
import s from './misc.module.css';

/** A shared result. The link carries the plan; this page re-runs the engine, so the score is verified, not trusted. */
export function Share() {
  const { shareId = '' } = useParams();
  const data = useMemo(() => {
    const p = decodeShare(shareId);
    if (!p) return null;
    const ch = p.k === 'chapter' ? CHAPTERS.find((c) => String(c.n) === p.id && c.kind !== 'year') : null;
    const sc = p.k === 'daily' ? (/^\d{4}-\d{2}-\d{2}$/.test(p.id) ? dailyScenario(p.id).scenario : null) : ch?.scenario ?? null;
    if (!sc) return { p, verified: false as const };
    const r = playScenario(sc, p.p, { counterfactuals: false });
    const t = starThresholds(sc, undefined, ch?.target);
    return { p, verified: Math.abs(r.value - p.v) < 0.11, value: r.value, stars: starsFor(r.value, t), sentence: planSentence(p.p, sc), to: p.k === 'daily' ? '/daily' : `/play/c/${p.id}` };
  }, [shareId]);
  if (!data) return <div className={s.page}><PageHead eyebrow="Shared result" title="This link doesn’t open" lede="It may have been cut off when it was copied." /><Link to="/play">Play The Fine Print</Link></div>;
  const { p } = data;
  return (
    <div className={s.page}>
      <PageHead eyebrow={p.k === 'daily' ? `Daily Desk · ${p.id}` : `Chapter ${p.id}`} title={<>{p.n} made <span className={`num ${p.v >= 0 ? 'real' : 'leak'}`}>{lakh(p.v)}</span></>} lede="real profit for the bank. Can you beat it?" />
      <section className={s.panel}>
        <p className={s.verify}>{'verified' in data && data.verified ? <><Icon name="check" size={18} /> Verified: we re-ran this plan and got the same result{'stars' in data ? `, ${'★'.repeat(data.stars ?? 0)}` : ''}.</> : <><Icon name="x" size={18} /> We couldn’t reproduce this score. Treat it as a claim.</>}</p>
        {"sentence" in data && <details><summary>See their plan (spoiler)</summary><p className="voice" style={{ fontSize: 18, marginTop: 8 }}>“{data.sentence}”</p></details>}
        <div className={s.row}>
          {'to' in data && <Link className={s.cta} to={data.to!}>Take the challenge</Link>}
          <Link to="/">What is this?</Link>
        </div>
      </section>
    </div>
  );
}
export default Share;
