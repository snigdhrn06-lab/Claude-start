import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, Sparkles, Trash2, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Bunk } from '../components/Bunk.tsx'
import { PdfPage, SlideCard } from '../components/Source.tsx'
import { ago, btn, Button, Empty, LinkButton, Modal, Pill, plural, Sample } from '../components/ui.tsx'
import { deckById } from '../content/slides.ts'
import { aiStatus, aiTopics, MAX_CHARS, MAX_PAGES, type AiStatus } from '../lib/ai.ts'
import { loadPdf } from '../lib/files.ts'
import { rulesTopics } from '../lib/rules.ts'
import { play } from '../lib/sound.ts'
import { allTopics, isPulled, rematches, useStore } from '../lib/store.ts'
import { currentWeek } from '../lib/weeks.ts'
import { originName } from './Catch.tsx'

export function FilePage() {
  const { id = '' } = useParams()
  const s = useStore()
  const nav = useNavigate()
  const file = s.files.find((f) => f.id === id)
  const deck = deckById(id)
  const [at, setAt] = useState(1)
  const [removing, setRemoving] = useState(false)
  if (!file) return <Empty mood="think" title="That file isn't here"><LinkButton to="/courses">My courses</LinkButton></Empty>
  const course = s.courses.find((c) => c.id === file.courseId)
  const claims = allTopics(s).filter((t) => t.fileId === id && !isPulled(t, s))
  // Rematches only mean something with the files closed, so the app holds up its end.
  const live = rematches(s).filter((r) => r.isDue && r.topic.fileId === id)
  return (
    <>
      <Link to={`/courses/${file.courseId}`} className={btn('ghost', 'md', '-ml-3 mb-2')}><ArrowLeft size={18} />{course?.name}</Link>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3"><div className="min-w-0"><h1 className="text-3xl font-extrabold break-words sm:text-4xl">{file.title}</h1><p className="mt-1 text-soft"><span className="break-all">{file.name}</span> · {plural(file.pages, 'page')} · added {ago(file.addedAt)} {deck && <Sample>Sample file</Sample>}</p></div>
        {deck ? <a href={`/demo/${file.name}#page=${at}`} target="_blank" rel="noreferrer" className={btn('line')}>Open the PDF <ExternalLink size={16} /></a> : <Button look="line" onClick={() => setRemoving(true)}><Trash2 size={17} />Remove</Button>}</header>
      {live.length > 0 && <p className="mb-4 rounded-ctl bg-amber-soft px-4 py-3 text-amber-ink">Bunk is waiting for a rematch on {live.map((r) => r.topic.title.toLowerCase()).join(' and ')}. Play it before you reread this. <Link className="font-semibold underline" to={`/play/${live[0].topic.id}?rematch`}>Play it now</Link></p>}
      <div className="grid items-start gap-6 lg:grid-cols-[1.45fr_1fr]">
        <section aria-label="Pages">{deck ? <SlideCard slide={deck.slides[at - 1]} no={at} total={deck.slides.length} /> : <PdfPage fileId={id} page={at} />}
          <div className="mt-3 flex items-center justify-center gap-3"><button type="button" className={btn('line')} disabled={at <= 1} onClick={() => setAt(at - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button><span className="tabular-nums">Page {at} of {file.pages}</span><button type="button" className={btn('line')} disabled={at >= file.pages} onClick={() => setAt(at + 1)} aria-label="Next page"><ChevronRight size={18} /></button></div></section>
        <div className="space-y-5">
          {!deck && <Generate fileId={id} title={file.title} courseId={file.courseId} pages={file.pages} has={claims.length} />}
          {claims.length > 0 && <section className="card p-5"><h2 className="text-xl font-bold">What Bunk says about it</h2><ul className="mt-2 divide-y divide-line">{claims.map((t) => { const played = s.attempts.some((a) => a.topicId === t.id && a.mode === 'challenge'); return (
            <li key={t.id} className="py-3"><p className="font-medium">"{t.claim}"</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="flex items-center gap-2 text-[15px] text-soft">{played ? `Settled on page ${t.page}` : 'Page shown after you guess'}{t.origin !== 'curated' && <Pill tone="amber">{originName[t.origin]}</Pill>}</span><LinkButton to={`/play/${t.id}`} look={played ? 'line' : 'amber'}>{played ? 'Practise' : 'Call it'}</LinkButton></div></li>) })}</ul></section>}
        </div>
      </div>
      {removing && <Modal title="Remove this file?" onClose={() => setRemoving(false)}><p>Bunk's unplayed claims about it go too. Notes you've already written stay.</p><div className="mt-5 flex gap-2"><Button onClick={() => { s.removeFile(id); nav(`/courses/${file.courseId}`) }}>Remove it</Button><Button look="line" onClick={() => setRemoving(false)}>Keep it</Button></div></Modal>}
    </>
  )
}

function Generate({ fileId, title, courseId, pages, has }: { fileId: string; title: string; courseId: string; pages: number; has: number }) {
  const s = useStore()
  const [status, setStatus] = useState<AiStatus | null>(null)
  const [from, setFrom] = useState(1)
  const [to, setTo] = useState(Math.min(pages, MAX_PAGES))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ bad: boolean; text: string } | null>(null)
  useEffect(() => { void aiStatus().then(setStatus) }, [])
  const lo = Math.max(1, Math.min(from || 1, pages)), hi = Math.max(lo, Math.min(to || pages, pages, lo + MAX_PAGES - 1))

  async function run(ai: boolean) {
    setBusy(true); setMsg(null)
    try {
      const stored = await loadPdf(fileId)
      if (!stored) throw new Error("The file isn't in this browser any more. Upload it again.")
      const text = stored.pages.slice(lo - 1, hi)
      const ctx = { courseId, fileId, week: currentWeek(s.profile.semesterStart, new Date()) }
      let made, note = ''
      if (ai) {
        const send = text.map((t, i) => ({ page: lo + i, text: t })).filter((p) => p.text)
        if (!send.length) throw new Error('Those pages have no readable text.')
        if (send.some((p) => p.text.length > 12_000) || send.reduce((n, p) => n + p.text.length, 0) > MAX_CHARS) throw new Error('That range is too long for one go. Pick fewer pages.')
        const r = await aiTopics(title, send, ctx)
        made = r.topics
        if (r.dropped) note = ` ${r.dropped} more ${r.dropped === 1 ? "didn't" : "didn't"} survive the source check and ${r.dropped === 1 ? 'was' : 'were'} thrown out.`
      } else {
        const known = new Set(allTopics(useStore.getState()).filter((t) => t.fileId === fileId).map((t) => t.quote))
        made = rulesTopics(text, { ...ctx, from: lo }).filter((t) => !known.has(t.quote)).map((t, i) => ({ ...t, id: `r-${fileId}-${Date.now().toString(36)}-${i}` }))
      }
      if (!made.length) setMsg({ bad: true, text: `Bunk couldn't find a line on pages ${lo} to ${hi} that settles a claim clearly, so he's keeping quiet.${note} Try other pages.` })
      else { s.addTopics(made); play.notify(); setMsg({ bad: false, text: `${plural(made.length, 'claim')} from pages ${lo} to ${hi}. Each one cites a line that's really there.${note}` }) }
    } catch (e) { setMsg({ bad: true, text: (e as Error).message }) }
    setBusy(false)
  }
  const num = (v: string) => Math.floor(+v) || 0
  return (
    <section className="card p-5"><div className="flex items-start gap-4"><Bunk mood={busy ? 'think' : has ? 'smug' : 'idle'} arms={false} className="h-24 shrink-0" /><div><h2 className="text-xl font-bold">{busy ? 'Bunk is skimming' : has ? 'Want more claims?' : 'Let Bunk read it'}</h2><p className="mt-1 text-[15px] text-soft" role="status">{busy ? (status?.ai ? 'Writing claims, then checking each one against your page. Usually under a minute.' : 'Looking for lines he can twist.') : "He'll make up to five claims. Every one has to point to a line in your file."}</p></div></div>
      {pages > 1 && <fieldset disabled={busy} className="mt-4 flex items-end gap-2.5"><label className="flex-1"><span className="text-[15px] font-semibold">From page</span><input type="number" min={1} max={pages} className="field" value={from || ''} onChange={(e) => setFrom(num(e.target.value))} /></label><label className="flex-1"><span className="text-[15px] font-semibold">To page</span><input type="number" min={1} max={pages} className="field" value={to || ''} onChange={(e) => setTo(num(e.target.value))} /></label></fieldset>}
      {(to || pages) - lo + 1 > MAX_PAGES && <p className="mt-2 text-[15px] text-soft">He reads {MAX_PAGES} pages at a time, so this covers {lo} to {hi}.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {status?.ai && <Button disabled={busy} onClick={() => void run(true)}><Sparkles size={18} />Write claims with AI</Button>}
        {status && <Button look={status.ai ? 'line' : 'cobalt'} disabled={busy} onClick={() => void run(false)}>{status.ai ? 'Without AI' : 'Make claims without AI'}</Button>}</div>
      {status && !status.ai && <p className="mt-3 rounded-ctl bg-amber-soft px-4 py-3 text-[15px] text-amber-ink"><b>No AI is connected here.</b> Bunk will use a simple rule: take a real sentence from your page and flip the word that matters. It's rougher, but the source is always real.</p>}
      {status?.ai && <p className="mt-3 text-[15px] text-soft">With AI, the text of these pages is sent to {status.model} to write the claims.</p>}
      {msg && <p role={msg.bad ? 'alert' : 'status'} className={`mt-3 flex gap-2 rounded-ctl px-4 py-3 text-[15px] ${msg.bad ? 'bg-bad-soft text-bad' : 'bg-good-soft text-good'}`}>{msg.bad && <TriangleAlert size={18} className="mt-0.5 shrink-0" />}{msg.text}</p>}
    </section>
  )
}
