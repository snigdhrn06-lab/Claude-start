import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { btn, Button, Modal, PageHead, Pill } from '../components/ui.tsx'
import { aiStatus, type AiStatus } from '../lib/ai.ts'
import { play } from '../lib/sound.ts'
import { useStore } from '../lib/store.ts'

export function Settings() {
  const s = useStore()
  const nav = useNavigate()
  const iso = (d: string) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }
  const [f, setF] = useState({ name: s.profile.name, programme: s.profile.programme, start: iso(s.profile.semesterStart) })
  const [saved, setSaved] = useState(false)
  const [ask, setAsk] = useState<'reset' | 'empty' | null>(null)
  const [own, setOwn] = useState('')
  const [ai, setAi] = useState<AiStatus | null>(null)
  useEffect(() => { void aiStatus().then(setAi) }, [])
  const up = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setSaved(false) }
  return (
    <div className="mx-auto max-w-3xl">
      <PageHead title="Profile and settings" />
      <div className="space-y-6">
        <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); if (!f.name.trim() || !f.start) return; const same = f.start === iso(s.profile.semesterStart); s.setProfile({ name: f.name.trim(), programme: f.programme.trim(), ...(same ? {} : { semesterStart: new Date(`${f.start}T07:00:00`).toISOString() }) }); setSaved(true); play.pick() }}>
          <h2 className="text-2xl font-bold">You</h2>
          <div className="grid gap-4 sm:grid-cols-2"><label><span className="font-semibold">Name</span><input className="field mt-1" required maxLength={40} value={f.name} onChange={(e) => up({ name: e.target.value })} /></label><label><span className="font-semibold">Programme</span><input className="field mt-1" maxLength={60} value={f.programme} onChange={(e) => up({ programme: e.target.value })} /></label>
            <label><span className="font-semibold">Semester started on</span><input type="date" className="field mt-1" required max={iso(new Date().toISOString())} value={f.start} onChange={(e) => up({ start: e.target.value })} /></label></div>
          <div className="flex items-center gap-3"><button type="submit" className={btn('cobalt')}>Save</button><span role="status" className="text-good">{saved && 'Saved'}</span></div></form>
        <section className="card p-6"><h2 className="text-2xl font-bold">Sound</h2><label className="mt-3 flex min-h-11 cursor-pointer items-center justify-between gap-4"><span>Taps, stamps and small victories. Nothing depends on them.</span><input type="checkbox" role="switch" className="size-6 shrink-0 accent-cobalt" checked={s.sound} onChange={(e) => { s.setSound(e.target.checked); play.right() }} /></label></section>
        <section className="card p-6"><h2 className="text-2xl font-bold">AI</h2><p className="mt-2 flex flex-wrap items-center gap-2">{ai === null ? 'Checking…' : ai.ai ? <><Pill tone="good">Connected</Pill>{ai.model} writes and checks claims for your uploads.</> : <><Pill tone="amber">Not connected</Pill>Uploads use the simple no-AI method.</>}</p><p className="mt-2 text-[15px] text-soft">The sample courses never use live AI. Their questions were written in advance and checked against the sample slides.</p></section>
        <section className="card p-6"><h2 className="text-2xl font-bold">Your data</h2><p className="mt-2 text-soft">Everything is saved in this browser: no account, no sync. Clearing site data or switching phones starts you over, so export your notes if they matter.</p>
          <div className="mt-4 flex flex-wrap gap-2"><Button look="line" onClick={() => setAsk('reset')}>Reset to Riya's demo</Button><Button look="line" onClick={() => setAsk('empty')}>Start with my own name</Button></div></section>
      </div>
      {ask && <Modal title={ask === 'reset' ? 'Reset the demo?' : 'Start your own semester?'} onClose={() => setAsk(null)}>
        <p>This clears the notes, rounds and uploads in this browser{ask === 'reset' ? ' and brings back the sample semester.' : ' and gives you an empty one.'}</p>
        <form className="mt-4" onSubmit={(e) => { e.preventDefault(); if (ask === 'reset') s.resetDemo(); else { if (!own.trim()) return; s.startEmpty(own.trim()) } nav('/') }}>
          {ask === 'empty' && <label className="mb-4 block"><span className="font-semibold">Your name</span><input className="field mt-1" required autoFocus maxLength={40} value={own} onChange={(e) => setOwn(e.target.value)} /></label>}
          <div className="flex gap-2"><button type="submit" className={btn('cobalt')}>{ask === 'reset' ? 'Reset' : 'Clear and start'}</button><Button look="line" onClick={() => setAsk(null)}>Cancel</Button></div></form></Modal>}
    </div>
  )
}
