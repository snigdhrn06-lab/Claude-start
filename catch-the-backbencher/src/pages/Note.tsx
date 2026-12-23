import { ArrowLeft, FileText, Pencil, Printer } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { BunkFace } from '../components/Bunk.tsx'
import { SourceModal } from '../components/Source.tsx'
import { ago, btn, Button, day, Empty, LinkButton, Pill } from '../components/ui.tsx'
import { play } from '../lib/sound.ts'
import { allTopics, rematches, useStore } from '../lib/store.ts'
import { latestCounted } from '../lib/weeks.ts'
import { noteLine, PrintNotes } from './Notes.tsx'

export function NotePage() {
  const { id } = useParams()
  const s = useStore()
  const n = s.notes.find((x) => x.id === id)
  const [edit, setEdit] = useState(false)
  const [line, setLine] = useState(n?.line ?? '')
  const [remark, setRemark] = useState(n?.remark ?? '')
  const [source, setSource] = useState(false)
  if (!n) return <Empty mood="think" title="That note isn't here">It may belong to a demo you've since reset.<br /><LinkButton to="/notes">All notes</LinkButton></Empty>
  const course = s.courses.find((c) => c.id === n.courseId)?.name ?? 'Removed course'
  const file = s.files.find((f) => f.id === n.fileId)
  const kept = latestCounted(n.topicId, s.checks)?.correct
  const due = rematches(s).find((r) => r.topic.id === n.topicId)
  const i = n.strike ? n.claim.indexOf(n.strike) : -1
  const save = (e: React.FormEvent) => { e.preventDefault(); if (!line.trim()) return; s.editNote(n.id, { line: line.trim(), remark: remark.trim() }); setEdit(false); play.pick() }
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><Link to="/notes" className={btn('ghost', 'md', '-ml-3')}><ArrowLeft size={18} />All notes</Link>
        <div className="flex gap-2"><Button look="line" onClick={() => window.print()}><Printer size={18} />PDF</Button>{!edit && <Button onClick={() => setEdit(true)}><Pencil size={17} />Edit</Button>}</div></div>
      <article className="drop-shadow-[0_14px_28px_rgb(10_26_85/0.14)]"><div className="torn ruled rounded-b-[24px] pt-10 pr-5 pb-10 pl-17 sm:pr-12 sm:pl-22">
        <p className="text-soft">{course} · Week {n.week} · {day(n.createdAt)}</p><h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{n.title}</h1>
        {edit ? (
          <form onSubmit={save} className="mt-6 space-y-4 rounded-card bg-white p-4 ring-1 ring-line"><label className="block"><span className="font-semibold">{n.before} …</span><input className="field mt-1 font-hand text-xl text-cobalt" value={line} onChange={(e) => setLine(e.target.value)} maxLength={200} required autoFocus /></label>
            <label className="block"><span className="font-semibold">Anything to add?</span><textarea className="field mt-1" rows={4} value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="An example, a doubt, what sir said in class" maxLength={2000} /></label>
            <div className="flex gap-2"><button type="submit" className={btn('cobalt')}>Save</button><Button look="line" onClick={() => { setEdit(false); setLine(n.line); setRemark(n.remark) }}>Cancel</Button></div></form>
        ) : (<><p className="mt-5 font-hand text-[1.7rem] leading-[1.5] font-bold text-cobalt sm:text-4xl sm:leading-[1.45]">{noteLine(n)}</p>{n.remark && <p className="mt-3 font-hand text-xl whitespace-pre-line text-cobalt">{n.remark}</p>}</>)}
        <h2 className="mt-8 text-lg font-bold text-soft">In full</h2><p className="mt-1 text-xl">{n.correct}</p>
        {n.donkey && <p className="mt-4 rounded-ctl bg-amber-soft px-4 py-3 text-amber-ink"><b>Donkey version:</b> {n.donkey}</p>}
        <h2 className="mt-8 text-lg font-bold text-soft">What Bunk said</h2>
        <div className="mt-2 flex items-start gap-3"><BunkFace className="size-9" mood={n.truth === 'bluff' ? 'caught' : 'smug'} /><p className="text-lg">"{i >= 0 ? <>{n.claim.slice(0, i)}<s className="decoration-bad decoration-2">{n.strike}</s>{n.claim.slice(i + n.strike!.length)}</> : n.claim}" <Pill tone={n.truth === 'bluff' ? 'bad' : 'good'}>{n.truth === 'bluff' ? 'Bluff' : 'Sahi'}</Pill></p></div>
        <h2 className="mt-8 text-lg font-bold text-soft">Where it's from</h2><blockquote className="mt-2 border-l-[3px] border-amber pl-3 text-lg">{n.quote}</blockquote>
        <Button look="line" className="mt-3 !justify-start text-left" onClick={() => setSource(true)}><FileText size={18} className="shrink-0" /><span className="break-all">Page {n.page}, {file?.name ?? 'removed file'}</span></Button>
      </div></article>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-card bg-mist p-5"><p>{kept ? 'You still knew this weeks later. It counts towards Weeks Kept.' : due?.isDue ? 'Bunk is ready for a rematch on this. Close the note first.' : due ? `Bunk will test you on this ${ago(due.due)}.` : 'No rematch planned.'}</p>
        {due?.isDue ? <LinkButton to={`/play/${n.topicId}?rematch`}>Play the rematch</LinkButton> : allTopics(s).some((t) => t.id === n.topicId) && <LinkButton to={`/play/${n.topicId}`} look="line">Practise again</LinkButton>}</div>
      {source && <SourceModal fileId={n.fileId} page={n.page} quote={n.quote} onClose={() => setSource(false)} />}
      <PrintNotes notes={[n]} course={() => course} file={() => file?.name ?? 'removed file'} />
    </div>
  )
}
