import { ArrowDownUp, Download, Printer, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { Button, day, Empty, LinkButton, PageHead } from '../components/ui.tsx'
import { completeLine } from '../lib/grade.ts'
import { useStore, type Note } from '../lib/store.ts'

export const noteLine = (n: Note) => completeLine({ before: n.before, after: n.after, answer: '', hint: '', concepts: [] }, n.line)

export function toMarkdown(notes: Note[], course: (id: string) => string, file: (n: Note) => string) {
  const byCourse = Map.groupBy(notes, (n) => n.courseId)
  return ['# My notes', '', ...[...byCourse].flatMap(([id, list]) => [`## ${course(id)}`, '', ...list.flatMap((n) => [
    `### ${n.title}`, '', `**${noteLine(n)}**`, '', n.correct, '', `- Bunk said: "${n.claim}" (${n.truth === 'bluff' ? 'a bluff' : 'he was right'})`, `- Source: ${file(n)}, page ${n.page}: "${n.quote}"`, ...(n.remark ? [`- Mine: ${n.remark.replace(/\n+/g, ' ')}`] : []), `- Week ${n.week}, ${day(n.createdAt)}`, '',
  ])])].join('\n')
}

export function Notes() {
  const s = useStore()
  const [q, setQ] = useState('')
  const [course, setCourse] = useState('')
  const [topic, setTopic] = useState('')
  const [sort, setSort] = useState('new')
  const courseName = (id: string) => s.courses.find((c) => c.id === id)?.name ?? 'Removed course'
  const fileName = (n: Note) => s.files.find((f) => f.id === n.fileId)?.name ?? 'removed file'
  const topics = [...new Set(s.notes.filter((n) => !course || n.courseId === course).map((n) => n.title))].sort()
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    const hit = s.notes.filter((n) => (!course || n.courseId === course) && (!topic || n.title === topic) && words.every((w) => `${n.title} ${n.claim} ${n.correct} ${noteLine(n)} ${n.remark} ${n.quote}`.toLowerCase().includes(w)))
    return hit.sort((a, b) => sort === 'new' ? b.createdAt.localeCompare(a.createdAt) : sort === 'old' ? a.createdAt.localeCompare(b.createdAt) : a.title.localeCompare(b.title))
  }, [s.notes, q, course, topic, sort])
  const download = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([toMarkdown(list, courseName, fileName)], { type: 'text/markdown' }))
    a.download = 'my-notes.md'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  if (!s.notes.length) return <><PageHead title="My notes" /><Empty title="Blank pages, for now">Every line you finish with Bunk lands here, in your own words.<br /><LinkButton to="/catch">Catch a bluff</LinkButton></Empty></>
  return (
    <>
      <PageHead title="My notes" sub="The lines you finished yourself. Exam week starts here, not from zero."><Button look="line" onClick={() => window.print()} disabled={!list.length}><Printer size={18} />Save as PDF</Button><Button look="line" onClick={download} disabled={!list.length}><Download size={18} />Markdown</Button></PageHead>
      <div className="mb-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]">
        <label className="relative"><span className="sr-only">Search notes</span><Search size={19} className="absolute top-3.5 left-3.5 text-soft" /><input type="search" className="field pl-11" placeholder="Search your notes" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select className="field" aria-label="Course" value={course} onChange={(e) => { setCourse(e.target.value); setTopic('') }}><option value="">All courses</option>{s.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className="field" aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}><option value="">All topics</option>{topics.map((t) => <option key={t}>{t}</option>)}</select>
        <label className="relative"><ArrowDownUp size={17} className="absolute top-3.5 left-3.5 text-soft" /><select className="field pl-10" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}><option value="new">Newest first</option><option value="old">Oldest first</option><option value="az">Topic A to Z</option></select></label>
      </div>
      <p className="sr-only" aria-live="polite">{list.length} notes shown</p>
      {list.length ? (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{list.map((n) => (
          <li key={n.id} className="drop-shadow-[0_8px_16px_rgb(10_26_85/0.12)]"><Link to={`/notes/${n.id}`} className="torn ruled flex h-full flex-col rounded-b-card pt-7 pr-5 pb-4 pl-16 transition-transform duration-200 hover:-translate-y-1 hover:-rotate-[0.4deg]">
            <span className="text-[15px] text-soft">{courseName(n.courseId)}</span><b className="font-display text-xl leading-tight">{n.title}</b>
            <span className="mt-3 font-hand text-[1.3rem] leading-[34px] text-cobalt">{noteLine(n)}</span>
            <span className="mt-auto pt-4 text-[15px] text-soft">Page {n.page} · Week {n.week} · {day(n.createdAt)}</span></Link></li>))}</ul>
      ) : <Empty mood="think" title="Nothing matches">Try fewer words or clear the filters.<br /><Button look="line" onClick={() => { setQ(''); setCourse(''); setTopic('') }}>Clear filters</Button></Empty>}
      <PrintNotes notes={list} course={courseName} file={fileName} />
    </>
  )
}

export const PrintNotes = ({ notes, course, file }: { notes: Note[]; course: (id: string) => string; file: (n: Note) => string }) => createPortal(
  <div className="print-only text-black"><h1 className="mb-6 text-3xl font-bold">My notes</h1>{notes.map((n) => (
    <article key={n.id} className="mb-6 break-inside-avoid border-t border-line pt-4"><p className="text-sm">{course(n.courseId)} · Week {n.week} · {day(n.createdAt)}</p><h2 className="text-xl font-bold">{n.title}</h2><p className="my-2 font-hand text-2xl text-cobalt">{noteLine(n)}</p><p>{n.correct}</p>{n.remark && <p className="mt-1 italic">{n.remark}</p>}<p className="mt-2 text-sm">Bunk said: "{n.claim}" ({n.truth === 'bluff' ? 'a bluff' : 'he was right'}). Source: {file(n)}, page {n.page}.</p></article>))}</div>, document.body)
