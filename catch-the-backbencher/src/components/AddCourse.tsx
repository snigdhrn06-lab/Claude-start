import { useState } from 'react'
import { useStore } from '../lib/store.ts'
import { btn } from './ui.tsx'

export function AddCourseForm({ onAdded }: { onAdded: (id: string) => void }) {
  const s = useStore()
  const [f, setF] = useState({ name: '', code: '', about: '' })
  const dup = s.courses.some((c) => c.name.toLowerCase() === f.name.trim().toLowerCase())
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (f.name.trim() && !dup) onAdded(s.addCourse({ name: f.name.trim(), code: f.code.trim(), about: f.about.trim() })) }}>
      <label className="block"><span className="font-semibold">Course name</span><input className="field mt-1" value={f.name} maxLength={60} required autoFocus onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Business Law" /></label>
      {dup && <p role="alert" className="text-bad">You already have a course with that name.</p>}
      <label className="block"><span className="font-semibold">Code <span className="font-normal text-soft">(optional)</span></span><input className="field mt-1" value={f.code} maxLength={20} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="BCOM 105" /></label>
      <label className="block"><span className="font-semibold">What's it about? <span className="font-normal text-soft">(optional)</span></span><input className="field mt-1" value={f.about} maxLength={140} onChange={(e) => setF({ ...f, about: e.target.value })} /></label>
      <button type="submit" disabled={!f.name.trim() || dup} className={btn('cobalt')}>Add course</button>
    </form>
  )
}
