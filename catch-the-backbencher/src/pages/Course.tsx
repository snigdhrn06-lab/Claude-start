import { ArrowLeft, ArrowRight, Check, FileText, FileUp } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ago, btn, Button, Empty, hue, LinkButton, plural, Pill } from '../components/ui.tsx'
import { UploadModal } from '../components/Upload.tsx'
import type { CourseFile } from '../content/types.ts'
import { allTopics, freshTopics, isPulled, rematches, useStore } from '../lib/store.ts'
import { latestCounted } from '../lib/weeks.ts'
import { ActivityRow } from './Dashboard.tsx'
import { noteLine } from './Notes.tsx'

export function FileList({ files, showCourse }: { files: CourseFile[]; showCourse?: boolean }) {
  const s = useStore()
  const topics = allTopics(s)
  return <ul className="card divide-y divide-line px-2 sm:px-3">{files.map((f) => { const n = topics.filter((t) => t.fileId === f.id).length; return (
    <li key={f.id}><Link to={`/files/${f.id}`} className="flex min-h-18 items-center gap-3 rounded-ctl p-2.5 hover:bg-paper"><span className="grid size-11 shrink-0 place-items-center rounded-ctl bg-mist text-cobalt"><FileText size={21} /></span>
      <span className="min-w-0 flex-1"><b className="block truncate">{f.title}</b><span className="block text-[15px] text-soft">{showCourse && `${s.courses.find((c) => c.id === f.courseId)?.name} · `}{plural(f.pages, 'page')} · Week {f.week} · {ago(f.addedAt)}</span></span>
      <span className="hidden text-[15px] text-soft sm:block">{n ? plural(n, 'claim') : 'Not read by Bunk yet'}</span><ArrowRight size={18} className="shrink-0 text-soft" /></Link></li>) })}</ul>
}

export function CoursePage() {
  const { id } = useParams()
  const s = useStore()
  const [up, setUp] = useState(false)
  const c = s.courses.find((x) => x.id === id)
  if (!c) return <Empty mood="think" title="No such course"><LinkButton to="/courses">My courses</LinkButton></Empty>
  const files = s.files.filter((f) => f.courseId === c.id)
  const topics = allTopics(s).filter((t) => t.courseId === c.id && !isPulled(t, s)).sort((a, b) => a.week - b.week)
  const notes = s.notes.filter((n) => n.courseId === c.id)
  const fresh = freshTopics(s).filter((t) => t.courseId === c.id)
  const due = rematches(s).filter((r) => r.isDue)
  const acts = s.attempts.filter((a) => a.courseId === c.id && a.mode !== 'practice').slice(-5).reverse()
  return (
    <>
      <Link to="/courses" className={btn('ghost', 'md', '-ml-3 mb-2')}><ArrowLeft size={18} />My courses</Link>
      <header className="card relative mb-6 overflow-hidden p-6 pl-10 sm:p-8 sm:pl-12"><span className={`absolute inset-y-0 left-0 w-4 ${hue[c.hue].spine}`} />
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-soft">{c.code}</p><h1 className="text-3xl font-extrabold sm:text-4xl">{c.name}</h1>{c.about && <p className="mt-1.5 text-lg text-soft">{c.about}</p>}</div>
          <div className="flex flex-wrap gap-2">{fresh[0] && <LinkButton to={`/play/${fresh[0].id}`} look="amber">Catch Bunk on {c.short}</LinkButton>}<Button look="line" onClick={() => setUp(true)}><FileUp size={18} />Upload a PDF</Button></div></div></header>
      <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section><h2 className="mb-3 text-2xl font-bold">Topics and claims</h2>
            {topics.length ? <ul className="card divide-y divide-line px-5">{topics.map((t) => {
              const played = s.attempts.some((a) => a.topicId === t.id && a.mode === 'challenge')
              const note = notes.find((n) => n.topicId === t.id), d = due.find((r) => r.topic.id === t.id), kept = latestCounted(t.id, s.checks)?.correct
              return <li key={t.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3.5"><span className="min-w-0 flex-1 basis-56"><b>{t.title}</b><span className="block text-[15px] text-soft">Week {t.week}{played && ` · page ${t.page}`}</span></span>
                <span className="flex items-center gap-2">{kept && <Pill tone="good"><Check size={14} strokeWidth={3.5} />Still right</Pill>}{!played ? <LinkButton to={`/play/${t.id}`} look="amber">Call it</LinkButton> : d ? <LinkButton to={`/play/${t.id}?rematch`}>Rematch</LinkButton> : note ? <LinkButton to={`/notes/${note.id}`} look="line">Note</LinkButton> : <LinkButton to={`/play/${t.id}`} look="line">Practise</LinkButton>}</span></li> })}</ul>
              : <div className="card p-6 text-soft">{files.length ? 'Open a file below and let Bunk read it.' : 'Upload a PDF and Bunk will start making claims about it.'}</div>}</section>
          <section><h2 className="mb-3 text-2xl font-bold">Files</h2>{files.length ? <FileList files={files} /> : <div className="card p-6 text-soft">Nothing here yet.</div>}</section>
        </div>
        <div className="space-y-6">
          <section className="card p-6"><h2 className="mb-2 text-2xl font-bold">Notes</h2>{notes.length ? <ul className="divide-y divide-line">{notes.slice(-4).reverse().map((n) => <li key={n.id}><Link to={`/notes/${n.id}`} className="block py-3 hover:text-cobalt"><span className="text-[15px] text-soft">{n.title}</span><span className="block font-hand text-lg leading-snug text-cobalt">{noteLine(n)}</span></Link></li>)}</ul> : <p className="text-soft">Your finished lines will show up here.</p>}</section>
          <section className="card p-6"><h2 className="mb-2 text-2xl font-bold">Recent rounds</h2>{acts.length ? acts.map((a) => <ActivityRow key={a.id} a={a} noteId={notes.find((n) => n.topicId === a.topicId)?.id} />) : <p className="text-soft">No rounds yet.</p>}</section>
        </div>
      </div>
      {up && <UploadModal courseId={c.id} onClose={() => setUp(false)} />}
    </>
  )
}
