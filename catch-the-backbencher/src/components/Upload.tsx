import { FileUp, Loader2, TriangleAlert } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { savePdf } from '../lib/files.ts'
import { play } from '../lib/sound.ts'
import { useStore } from '../lib/store.ts'
import { currentWeek } from '../lib/weeks.ts'
import { AddCourseForm } from './AddCourse.tsx'
import { btn, Modal } from './ui.tsx'

const MAX_MB = 25

export function UploadModal({ courseId, onClose }: { courseId?: string; onClose: () => void }) {
  const s = useStore()
  const nav = useNavigate()
  const [course, setCourse] = useState(courseId ?? s.courses[0]?.id ?? '')
  const [over, setOver] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<{ name: string; done: number; total: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)

  async function take(file?: File) {
    if (!file || busy) return
    setError('')
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') return setError(`"${file.name}" isn't a PDF. Export your slides or notes as PDF first.`)
    if (file.size > MAX_MB * 1024 * 1024) return setError(`That file is ${(file.size / 1048576).toFixed(0)} MB. The limit is ${MAX_MB} MB.`)
    if (!file.size) return setError('That file is empty.')
    setBusy({ name: file.name, done: 0, total: 0 })
    try {
      const [data, pdf] = await Promise.all([file.arrayBuffer(), import('../lib/pdf.ts')])
      const pages = await pdf.extract(data, (done, total) => setBusy({ name: file.name, done, total }))
      const id = `f-${Date.now().toString(36)}`
      await savePdf(id, { data, pages })
      s.addFile({ id, courseId: course, name: file.name, title: file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '), week: currentWeek(s.profile.semesterStart, new Date()), pages: pages.length, addedAt: new Date().toISOString(), sizeKb: Math.round(file.size / 1024), demo: false })
      play.notify()
      nav(`/files/${id}`)
      onClose()
    } catch (e) {
      const name = (e as Error).name
      setError(name === 'QuotaExceededError' ? 'This browser is out of storage. Remove an old upload and try again.' : e instanceof Error && e.constructor.name !== 'Error' && !(e instanceof TypeError) && !(e instanceof DOMException) ? e.message : 'Something went wrong reading that file. Please try again.')
      setBusy(null)
    }
  }

  if (!s.courses.length) return <Modal title="First, name the course" onClose={onClose}><AddCourseForm onAdded={setCourse} /></Modal>
  return (
    <Modal title="Give Bunk a PDF to skim" onClose={onClose}>
      <label className="block"><span className="font-semibold">Course</span><select className="field mt-1" value={course} onChange={(e) => setCourse(e.target.value)} disabled={!!busy}>{s.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      {busy ? (
        <div className="mt-4 rounded-card bg-paper p-6" role="status"><p className="flex items-center gap-2 font-semibold"><Loader2 className="shrink-0 animate-spin text-cobalt" size={20} /><span className="truncate">{busy.name}</span></p>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-mist"><div className="h-full rounded-full bg-cobalt transition-[width]" style={{ width: busy.total ? `${(busy.done / busy.total) * 100}%` : '6%' }} /></div>
          <p className="mt-2 text-soft">{busy.total ? `Read ${busy.done} of ${busy.total} pages` : 'Opening the file'}</p></div>
      ) : (
        <div onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]) }} className={`mt-4 flex flex-col items-center rounded-card border-2 border-dashed px-5 py-9 text-center transition-colors ${over ? 'border-cobalt bg-mist' : 'border-line bg-paper'}`}>
          <FileUp size={34} className="text-cobalt" /><p className="mt-3 font-semibold">Drop a PDF here</p><p className="text-[15px] text-soft">Slides or notes with typed text, up to {MAX_MB} MB</p>
          <button type="button" className={btn('cobalt', 'md', 'mt-4')} onClick={() => input.current?.click()}>Choose a file</button>
          <input ref={input} type="file" accept="application/pdf,.pdf" className="sr-only" tabIndex={-1} aria-label="Choose a PDF" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = '' }} /></div>
      )}
      {error && <p role="alert" className="mt-4 flex gap-2.5 rounded-ctl bg-bad-soft p-4 text-bad"><TriangleAlert size={20} className="mt-0.5 shrink-0" />{error}</p>}
      <p className="mt-4 text-[15px] text-soft">The file stays in this browser. Its text goes to our server only if you ask the AI to write bluffs.</p>
    </Modal>
  )
}
