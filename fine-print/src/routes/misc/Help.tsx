import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHead } from '../../components/Page';
import { Button } from '../../components/Button';
import { TERMS, type TermId } from '../../content/terms';
import { HELP } from '../../content/help';
import { askHelp } from '../../ai/client';
import { useAIAvailable } from '../../game/useAI';
import { track } from '../../lib/analytics';
import s from './misc.module.css';

export function Help() {
  const [params] = useSearchParams();
  const term = params.get('term');
  const aiOn = useAIAvailable();
  const [q, setQ] = useState('');
  const [ans, setAns] = useState<{ answer: string; ids: string[]; source: 'ai' | 'scripted' } | null>(null);
  const [busy, setBusy] = useState(false);
  const docs = [...HELP, ...Object.entries(TERMS).map(([id, t]) => ({ id: `term-${id}`, title: t.label, body: t.card }))];
  useEffect(() => { if (term) document.getElementById(`term-${term}`)?.scrollIntoView({ block: 'center' }); }, [term]);
  return (
    <div className={s.page}>
      <PageHead eyebrow="Help" title="How can we help?" lede="Ask a question, or browse the guides and the glossary." />
      <section className={s.panel} aria-labelledby="ask-h">
        <h3 id="ask-h">Ask</h3>
        <form className={s.ask} onSubmit={async (e) => { e.preventDefault(); if (!q.trim()) return; setBusy(true); track('help_ask'); setAns(await askHelp(q, docs, aiOn)); setBusy(false); }}>
          <label className="sr-only" htmlFor="help-q">Your question</label>
          <input id="help-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Why did my ghost accounts disappear but profit fall?" maxLength={300} />
          <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Thinking…' : 'Ask'}</Button>
        </form>
        {ans && (
          <div className={s.answer} aria-live="polite">
            <p>{ans.answer} <span className={ans.source === 'ai' ? 'tag-ai' : 'tag-scripted'}>{ans.source === 'ai' ? 'AI' : 'Scripted'}</span></p>
            {ans.ids.length > 0 && <p className="muted">From: {ans.ids.map((id) => <a key={id} href={`#${id}`}>{docs.find((d) => d.id === id)?.title}</a>).reduce<React.ReactNode[]>((a, b, i) => (i ? [...a, ', ', b] : [b]), [])}</p>}
          </div>
        )}
      </section>
      <section aria-labelledby="g-h" className={s.guides}>
        <h3 id="g-h">Guides</h3>
        {HELP.map((h) => <details key={h.id} id={h.id} className={s.faq}><summary>{h.title}</summary><p>{h.body}</p></details>)}
      </section>
      <section className={s.panel} aria-labelledby="gl-h">
        <h3 id="gl-h">Glossary</h3>
        <dl className={s.gloss}>
          {(Object.entries(TERMS) as [TermId, (typeof TERMS)[TermId]][]).map(([id, t]) => (
            <div key={id} id={`term-${id}`} className={term === id ? s.focus : ''}><dt>{t.label}{'tech' in t && t.tech ? <span className="muted"> · {t.tech}</span> : null}</dt><dd>{t.card}</dd></div>
          ))}
        </dl>
      </section>
    </div>
  );
}
export default Help;
