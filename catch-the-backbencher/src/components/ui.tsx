import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { Course } from '../content/types.ts'
import { play } from '../lib/sound.ts'
import { Bunk, type Mood } from './Bunk.tsx'

const base = 'inline-flex items-center justify-center gap-2 rounded-ctl font-semibold transition-[transform,background-color,box-shadow,border-color] duration-150 active:translate-y-px active:scale-[0.985] disabled:opacity-45 disabled:pointer-events-none select-none text-center'
const looks = {
  amber: 'bg-amber text-ink shadow-[0_3px_0_#c98300] hover:bg-[#ffc244] active:shadow-[0_1px_0_#c98300]',
  cobalt: 'bg-cobalt text-white shadow-[0_3px_0_#0f2c8c] hover:bg-[#2350da] active:shadow-[0_1px_0_#0f2c8c]',
  line: 'bg-white text-navy border-[1.5px] border-line hover:border-cobalt-2 hover:bg-paper',
  ghost: 'text-cobalt hover:bg-mist',
  night: 'bg-white/10 text-white border border-white/20 hover:bg-white/18',
}
const sizes = { md: 'min-h-11 px-4 py-2', lg: 'min-h-13 px-6 py-3 text-lg' }
type Look = keyof typeof looks

export const btn = (look: Look = 'cobalt', size: keyof typeof sizes = 'md', extra = '') => `${base} ${looks[look]} ${sizes[size]} ${extra}`

export function Button({ look = 'cobalt', size = 'md', className = '', onClick, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look; size?: keyof typeof sizes }) {
  return <button type="button" {...p} onClick={(e) => { play.tap(); onClick?.(e) }} className={btn(look, size, className)} />
}
export function LinkButton({ to, look = 'cobalt', size = 'md', className = '', children }: { to: string; look?: Look; size?: keyof typeof sizes; className?: string; children: ReactNode }) {
  return <Link to={to} onClick={play.tap} className={btn(look, size, className)}>{children}</Link>
}

const pills = { mist: 'bg-mist text-navy', amber: 'bg-amber-soft text-amber-ink', good: 'bg-good-soft text-good', bad: 'bg-bad-soft text-bad', night: 'bg-white/12 text-white' }
export const Pill = ({ tone = 'mist', children, className = '' }: { tone?: keyof typeof pills; children: ReactNode; className?: string }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${pills[tone]} ${className}`}>{children}</span>
)

/** Marks illustrative content wherever it appears. */
export const Sample = ({ children = 'Sample data', night }: { children?: ReactNode; night?: boolean }) => (
  <span className={`inline-block rounded-md border border-dashed px-1.5 text-sm ${night ? 'border-white/40 text-sky' : 'border-soft/50 text-soft'}`}>{children}</span>
)

export function PageHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl"><h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>{sub && <p className="mt-2 text-lg text-soft">{sub}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}

export function Empty({ mood = 'sleep', title, children }: { mood?: Mood; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <Bunk mood={mood} className="h-36" />
      <h2 className="mt-5 text-2xl font-bold">{title}</h2>
      <div className="mt-2 max-w-md text-soft [&>a]:mt-5 [&>button]:mt-5">{children}</div>
    </div>
  )
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }} onMouseDown={(e) => { if (e.target === ref.current) onClose() }} className={`w-[calc(100vw-24px)] ${wide ? 'sm:max-w-4xl' : 'sm:max-w-lg'}`}>
      <div className="max-h-[calc(100dvh-24px)] overflow-y-auto rounded-card bg-white p-5 text-navy shadow-pop sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={id} className="text-2xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-full hover:bg-mist"><X size={22} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

/** Concentric arcs from the deck cover. */
export const Arcs = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 800 500" className={`pointer-events-none absolute ${className}`} aria-hidden preserveAspectRatio="xMaxYMax slice">
    <g fill="none" strokeWidth="58"><circle cx="600" cy="520" r="430" stroke="#0a1f8f" opacity=".75" /><circle cx="600" cy="520" r="330" stroke="#0d34a8" opacity=".8" /><circle cx="600" cy="520" r="230" stroke="#2f3a9c" opacity=".75" /></g>
  </svg>
)

export function ChaiGlass({ level = 0.6, className = 'h-10' }: { level?: number; className?: string }) {
  const top = 40 - 28 * level
  return (
    <svg viewBox="0 0 36 46" className={className} aria-hidden>
      <path d={`M${6 + (top - 4) * 0.09} ${top}h${24 - (top - 4) * 0.18}L27 41H9z`} fill="#e08a1b" /><path d={`M${6 + (top - 4) * 0.09} ${top}h${24 - (top - 4) * 0.18}`} stroke="#ffd9a0" strokeWidth="2.6" />
      <path d="M5 3h26l-3.6 39.5a2 2 0 0 1-2 1.8H10.600a2 2 0 0 1-2-1.800z" fill="rgb(255 255 255 / .25)" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 9l1.600 29M18 9v29M24 9l-1.600 29" stroke="currentColor" strokeWidth="1" opacity=".35" />
    </svg>
  )
}

export const hue: Record<Course['hue'], { spine: string; soft: string; dot: string }> = {
  cobalt: { spine: 'bg-cobalt', soft: 'bg-mist', dot: '#1b45c8' },
  navy: { spine: 'bg-navy', soft: 'bg-mist', dot: '#0a1a55' },
  sky: { spine: 'bg-cobalt-2', soft: 'bg-mist', dot: '#4f7df3' },
  amber: { spine: 'bg-amber', soft: 'bg-amber-soft', dot: '#ffb51f' },
}

const DF = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
export const day = (iso: string) => DF.format(new Date(iso))
export function ago(iso: string) {
  const at = new Date(iso), now = new Date()
  const d = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000)
  if (d === 0) return 'today'
  if (d === 1) return 'yesterday'
  if (d === -1) return 'tomorrow'
  if (d < 0) return `in ${-d} days`
  return d < 30 ? `${d} days ago` : day(iso)
}
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
