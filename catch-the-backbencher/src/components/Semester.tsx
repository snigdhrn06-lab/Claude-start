import { Check, Clock, Hourglass, RotateCcw } from 'lucide-react'
import { motion } from 'motion/react'
import type { WeekInfo, WeekState } from '../lib/weeks.ts'

const look: Record<WeekState, string> = {
  kept: 'bg-amber text-ink', due: 'bg-white text-cobalt ring-2 ring-inset ring-cobalt', slipped: 'bg-white text-soft ring-2 ring-inset ring-sky',
  waiting: 'bg-sky/60 text-navy', empty: 'bg-mist text-soft', future: 'text-soft/80 ring-[1.5px] ring-inset ring-line',
}
const lookNight: Record<WeekState, string> = {
  ...look, due: 'text-white ring-2 ring-inset ring-amber', slipped: 'text-sky ring-2 ring-inset ring-cobalt-2', waiting: 'bg-cobalt text-white', empty: 'bg-white/10 text-sky', future: 'text-sky/80 ring-[1.5px] ring-inset ring-white/20',
}
export const stateName: Record<WeekState, string> = {
  kept: 'Kept', due: 'Rematch due', slipped: 'Not kept yet', waiting: 'Caught, too early to count', empty: 'Nothing caught', future: 'Not here yet',
}
const Icon = ({ s, size = 15 }: { s: WeekState; size?: number }) =>
  s === 'kept' ? <Check size={size} strokeWidth={3.5} /> : s === 'due' ? <RotateCcw size={size} strokeWidth={2.6} /> : s === 'waiting' ? <Hourglass size={size} strokeWidth={2.4} /> : s === 'slipped' ? <Clock size={size} strokeWidth={2.4} /> : null

/** Sixteen seats, one per week. Only kept weeks turn amber. */
export function Seats({ weeks, night, pop, onPick, picked, rows }: { rows?: boolean; weeks: WeekInfo[]; night?: boolean; pop?: number[]; onPick?: (w: number) => void; picked?: number }) {
  const L = night ? lookNight : look
  return (
    <ol className={`grid grid-cols-8 gap-1.5 sm:gap-2 ${rows ? "" : "lg:grid-cols-16"}`} aria-label="The 16 weeks of the semester">
      {weeks.map((w, i) => {
        const inner = (
          <motion.span
            initial={pop ? false : { opacity: 0, y: 8 }} animate={pop?.includes(w.week) ? { opacity: 1, y: 0, scale: [1, 1.35, 1], rotate: [0, -8, 0] } : { opacity: 1, y: 0 }}
            transition={pop ? { duration: 0.7, delay: 0.5 } : { delay: i * 0.02, duration: 0.3 }}
            className={`flex ${rows ? "aspect-square sm:aspect-[4/3]" : "aspect-[4/5]"} w-full flex-col items-center justify-center rounded-[10px_10px_5px_5px] text-sm font-bold ${L[w.state]} ${picked === w.week ? 'outline-3 outline-offset-2 outline-cobalt-2' : ''}`}>
            <span className="h-4"><Icon s={w.state} /></span>{w.week}
          </motion.span>
        )
        const label = `Week ${w.week}: ${stateName[w.state]}`
        return <li key={w.week}>{onPick ? <button type="button" className="block w-full rounded-[10px] transition-transform hover:-translate-y-0.5" aria-label={label} aria-pressed={picked === w.week} title={label} onClick={() => onPick(w.week)}>{inner}</button> : <span title={label}><span className="sr-only">{label}</span>{inner}</span>}</li>
      })}
    </ol>
  )
}

export function SeatKey({ states = ['kept', 'due', 'slipped', 'waiting', 'empty'] as WeekState[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-soft">
      {states.map((s) => <li key={s} className="flex items-center gap-1.5"><span className={`grid size-5 place-items-center rounded-md ${look[s]}`}><Icon s={s} size={11} /></span>{stateName[s]}</li>)}
    </ul>
  )
}
