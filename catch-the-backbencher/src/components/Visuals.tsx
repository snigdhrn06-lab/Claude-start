import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useId, useState } from 'react'
import type { Visual } from '../content/types.ts'

const fill = { navy: 'bg-navy', cobalt: 'bg-cobalt', amber: 'bg-amber' }
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`

/** Drag the price cut and watch revenue. Same numbers as slide 15 at 10%. */
function Elasticity() {
  const [cut, setCut] = useState(10)
  const [elastic, setElastic] = useState(true)
  const id = useId()
  const ped = elastic ? 3 : 0.4
  const price = 20 * (1 - cut / 100), qty = 100 * (1 + (cut * ped) / 100)
  const before = 2000, after = price * qty, diff = Math.round(after - before)
  const max = 2700
  return (
    <div>
      <p className="font-semibold">Try it: a samosa stall cuts its ₹20 price</p>
      <div className="mt-3 inline-flex rounded-ctl bg-mist p-1" role="group" aria-label="How buyers react">
        {[true, false].map((e) => <button key={String(e)} type="button" aria-pressed={elastic === e} onClick={() => setElastic(e)} className={`min-h-10 rounded-[10px] px-3 text-[15px] font-semibold transition-colors ${elastic === e ? 'bg-white text-navy shadow-card' : 'text-soft'}`}>{e ? 'Buyers react a lot' : 'Buyers barely react'}</button>)}
      </div>
      <label htmlFor={id} className="mt-4 flex justify-between text-[15px]"><span>Price cut</span><b>{cut}% · now {inr(price * 100) === inr(Math.round(price) * 100) ? inr(price) : `₹${price.toFixed(1)}`}</b></label>
      <input id={id} type="range" min={0} max={20} step={5} value={cut} onChange={(e) => setCut(+e.target.value)} className="mt-1 h-8 w-full accent-cobalt" />
      <div className="mt-2 space-y-2.5">
        {[{ l: 'Before', v: before, t: `${inr(before)}`, c: 'bg-navy' }, { l: 'After', v: after, t: inr(after), c: 'bg-amber' }].map((r) => (
          <div key={r.l} className="grid grid-cols-[4rem_1fr] items-center gap-2 text-[15px]"><span className="text-soft">{r.l}</span>
            <div className="flex items-center gap-2"><motion.span className={`h-6 rounded-r-[4px] ${r.c}`} initial={false} animate={{ width: `${(r.v / max) * 78}%` }} transition={{ type: 'spring', stiffness: 200, damping: 24 }} /><b className="tabular-nums">{r.t}</b></div></div>
        ))}
      </div>
      <p className="mt-3 text-[15px]" aria-live="polite">{cut === 0 ? 'No cut, no change.' : <>Sells {Math.round(qty)} plates instead of 100. Takings {diff >= 0 ? 'rise' : 'fall'} by <b className={diff >= 0 ? 'text-good' : 'text-bad'}>{inr(Math.abs(diff))}</b>. {elastic ? 'Demand is elastic.' : 'Demand is inelastic.'}</>}</p>
    </div>
  )
}

export function VisualBlock({ v }: { v: Visual }) {
  if (v.kind === 'elasticity') return <Elasticity />
  if (v.kind === 'bars') {
    const max = Math.max(...v.rows.map((r) => r.value))
    return (
      <figure><figcaption className="font-semibold">{v.title}</figcaption>
        <div className="mt-3 space-y-3">{v.rows.map((r, i) => (
          <div key={r.label}><p className="text-[15px] text-soft">{r.label}</p><div className="flex items-center gap-2">
            <motion.span className={`h-5 min-w-[3px] rounded-r-[4px] ${fill[r.tone]}`} initial={{ width: 0 }} animate={{ width: `${(r.value / max) * 62}%` }} transition={{ delay: 0.2 + i * 0.12, duration: 0.6, ease: 'easeOut' }} /><b className="text-[15px] whitespace-nowrap">{r.show}</b></div></div>
        ))}</div><p className="mt-3 text-[15px] text-soft">{v.caption}</p></figure>
    )
  }
  if (v.kind === 'dots') {
    const x = (n: number) => `${((n - v.min) / (v.max - v.min)) * 100}%`
    return (
      <figure><figcaption className="font-semibold">{v.title}</figcaption>
        <div className="mt-3 space-y-3 px-2">{v.rows.map((r) => (
          <div key={r.label}><p className="-ml-2 text-[15px] text-soft">{r.label}</p>
            <div className="relative h-16">
              <span className="absolute inset-x-0 top-10 h-px bg-line" />
              {r.marks?.map((m, i) => <span key={m.label} className="absolute top-0 h-10 border-l-[1.5px] border-dashed border-soft" style={{ left: x(m.at) }}><span className={`absolute left-1.5 text-sm font-semibold whitespace-nowrap ${i ? 'top-0' : 'top-0'} ${r.marks!.length > 1 && i === 0 ? '-translate-x-0' : ''}`}>{r.marks!.length > 1 && i === 0 ? '' : m.label}</span></span>)}
              {r.dots.map((d, i) => <motion.span key={i} title={String(d)} className="absolute top-10 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cobalt ring-2 ring-white" style={{ left: x(d) }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + i * 0.07, type: 'spring' }} />)}
              {r.marks && r.marks.length > 1 && <span className="absolute top-12 text-sm font-semibold" style={{ left: x(r.marks[0].at), transform: 'translateX(-30%)' }}>{r.marks[0].label}</span>}
            </div></div>
        ))}</div><p className="mt-1 text-[15px] text-soft">{v.caption}</p></figure>
    )
  }
  return (
    <figure><figcaption className="font-semibold">{v.title}</figcaption>
      <div className="mt-3 flex flex-wrap items-center gap-2.5"><span className="rounded-ctl bg-mist px-3.5 py-2 font-semibold">{v.from}</span>
        <motion.span initial={{ x: -8, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 }}><ArrowRight className="text-cobalt" aria-label="leads to" /></motion.span><span className="rounded-ctl bg-amber-soft px-3.5 py-2 font-semibold">{v.to}</span></div>
      <p className="mt-3 text-[15px] text-soft">{v.caption}</p></figure>
  )
}
