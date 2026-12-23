import { ArrowRight, Flag } from 'lucide-react'
import { Link } from 'react-router'
import { Bunk, BunkFace } from '../components/Bunk.tsx'
import { ago, Arcs, btn, Empty, LinkButton, PageHead, Pill } from '../components/ui.tsx'
import { allTopics, freshTopics, isPulled, PULL_AT, rematches, reportCount, useStore } from '../lib/store.ts'

export const originName = { curated: 'Sample', ai: 'Written by AI', rules: 'No-AI bluff' } as const

export function Catch() {
  const s = useStore()
  const fresh = freshTopics(s)
  const all = rematches(s)
  const due = all.filter((r) => r.isDue), later = all.filter((r) => !r.isDue)
  const pulled = allTopics(s).filter((t) => isPulled(t, s))
  const name = (id: string) => s.courses.find((c) => c.id === id)?.name ?? 'Removed course'
  return (
    <>
      <PageHead title="Catch Bunk" sub="He skipped class. He has opinions anyway. Is he right (sahi) or bluffing?" />
      {due.length > 0 && (
        <section className="dark-surface relative mb-8 overflow-hidden rounded-[24px] bg-ink p-6 text-white sm:p-7"><Arcs className="inset-0 size-full opacity-70" />
          <div className="relative flex gap-6"><div className="min-w-0 flex-1"><h2 className="text-2xl font-bold">Bunk wants a rematch</h2><p className="mt-1 text-sky">It's been a month. Keep the files closed and see if it stuck.</p>
            <ul className="mt-4 space-y-2">{due.map((r) => <li key={r.topic.id}><Link to={`/play/${r.topic.id}?rematch`} className="flex min-h-14 items-center justify-between gap-3 rounded-ctl bg-white/10 px-4 py-2 transition-colors hover:bg-white/18"><span><b>{r.topic.title}</b><span className="block text-[15px] text-sky">Week {r.learned.week} · {name(r.topic.courseId)}</span></span><span className="flex items-center gap-1 font-semibold text-amber">Play <ArrowRight size={18} /></span></Link></li>)}</ul></div>
            <Bunk mood="win" className="hidden h-52 self-end sm:block" /></div></section>
      )}
      <h2 className="mb-3 text-2xl font-bold">New claims</h2>
      {fresh.length ? (
        <ul className="grid gap-4 md:grid-cols-2">{fresh.map((t) => (
          <li key={t.id}><Link to={`/play/${t.id}`} className="card group flex h-full flex-col p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift">
            <span className="flex flex-wrap items-center gap-2 text-[15px] text-soft"><BunkFace className="size-8" />{name(t.courseId)} · Week {t.week}{t.origin !== 'curated' && <Pill tone="amber">{originName[t.origin]}</Pill>}</span>
            <span className="mt-3 mb-4 font-display text-xl leading-snug font-bold">"{t.claim}"</span>
            <span className="mt-auto flex items-center justify-between text-[15px]"><span className="text-soft">About 60 seconds</span><span className={btn('amber', 'md', 'group-hover:bg-[#ffc244]')}>Call it</span></span>
            {reportCount(t, s) > 0 && <span className="mt-3 flex items-center gap-1.5 text-[15px] text-soft"><Flag size={15} />{reportCount(t, s)} of {PULL_AT} reports from class (sample)</span>}
          </Link></li>))}</ul>
      ) : <Empty title="Bunk has run out of things to say">Give him a new file and he'll skim it badly.<br /><LinkButton to="/courses?upload">Upload a PDF</LinkButton></Empty>}

      {later.length > 0 && <section className="mt-8"><h2 className="text-2xl font-bold">Coming back later</h2><ul className="card mt-3 divide-y divide-line px-5">{later.map((r) => <li key={r.topic.id} className="flex min-h-13 items-center justify-between gap-3 py-2"><span className="font-medium">{r.topic.title}</span><span className="text-right text-[15px] text-soft">{ago(r.due)}</span></li>)}</ul></section>}

      {pulled.length > 0 && <section className="mt-8"><h2 className="text-2xl font-bold">Pulled for review</h2><p className="mt-1 text-soft">Nobody gets shown these until someone checks them.</p><ul className="mt-3 space-y-2">{pulled.map((t) => <li key={t.id} className="flex items-start gap-3 rounded-ctl border-[1.5px] border-dashed border-line p-4 text-soft"><Flag size={18} className="mt-1 shrink-0" /><span>"{t.claim}"<span className="block text-[15px]">{t.origin === 'curated' ? `${reportCount(t, s)} reports, including yours` : 'You reported it'}</span></span></li>)}</ul></section>}

      <section className="mt-10 rounded-card bg-mist p-6"><h2 className="text-xl font-bold">House rules for Bunk</h2>
        <ul className="mt-3 grid gap-x-8 gap-y-2.5 text-[15px] md:grid-cols-2">
          <li><b>Every claim cites a page.</b> No page, no claim.</li><li><b>You always see the right answer</b> straight after your guess.</li>
          <li><b>Three reports pull a claim</b> from class until it's reviewed.</li><li><b>Chai is only points.</b> No money, no prizes, nothing to buy.</li>
          <li><b>No student rankings.</b> The class sees totals, never names.</li><li><b>Skipping a week costs nothing.</b> There's no streak to break.</li>
        </ul></section>
    </>
  )
}
