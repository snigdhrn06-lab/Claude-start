import { Bell, BookOpen, CalendarCheck, Check, ChevronRight, LayoutDashboard, NotebookPen, Settings as Cog, Volume2, VolumeX } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { play } from '../lib/sound.ts'
import { freshTopics, rematches, useStore } from '../lib/store.ts'
import { Bunk, BunkFace } from './Bunk.tsx'
import { ago, ChaiGlass, plural, Sample } from './ui.tsx'

const NAV = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { to: '/courses', label: 'My courses', short: 'Courses', icon: BookOpen },
  { to: '/catch', label: 'Catch Bunk', short: 'Catch', icon: null },
  { to: '/notes', label: 'My notes', short: 'Notes', icon: NotebookPen },
  { to: '/weeks', label: 'Weeks Kept', short: 'Weeks', icon: CalendarCheck },
]

function Popover({ label, button, children, tone = '' }: { label: string; button: ReactNode; children: (close: () => void) => ReactNode; tone?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div ref={ref} className="sm:relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => { play.tap(); setOpen(!open) }} className={`relative flex min-h-11 min-w-11 items-center justify-center rounded-full px-2 hover:bg-mist ${tone}`}>{button}</button>
      {open && <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }} className="absolute inset-x-3 top-16 z-50 rounded-card bg-white p-4 shadow-pop ring-1 ring-line sm:inset-x-auto sm:top-13 sm:right-0 sm:w-88">{children(() => setOpen(false))}</motion.div>}
    </div>
  )
}

/** Five things worth trying, ticked off from real activity. */
function DemoGuide({ close }: { close: () => void }) {
  const s = useStore()
  const mine = (x: { id: string }) => !x.id.startsWith('seed-')
  const due = rematches(s).find((r) => r.isDue)
  const newNote = s.notes.find(mine)
  const steps = [
    { done: s.attempts.some((a) => mine(a) && a.mode === 'challenge'), text: "Catch today's bluff", to: `/play/${freshTopics(s)[0]?.id ?? ''}` },
    { done: !!newNote, text: 'Finish the line and read the note it makes', to: newNote ? `/notes/${newNote.id}` : '/notes' },
    { done: s.weeksVisited, text: 'See why Weeks Kept did not move', to: '/weeks' },
    { done: s.checks.some(mine), text: 'Play a month-old rematch. Now it can move', to: due ? `/play/${due.topic.id}?rematch` : '/weeks' },
    { done: s.files.some((f) => !f.demo), text: 'Upload your own PDF', to: '/courses?upload' },
  ]
  return (
    <>
      <p className="font-display text-lg font-bold">You're trying this as Riya</p>
      <p className="mt-1 text-[15px] text-soft">Her courses, slides and history are samples. Everything you do from here is real and stays in this browser.</p>
      <ol className="mt-3 space-y-1">{steps.map((x) => (
        <li key={x.text}><Link to={x.to} onClick={close} className="flex min-h-11 items-center gap-3 rounded-ctl px-2 hover:bg-paper">
          <span className={`grid size-6 shrink-0 place-items-center rounded-full ${x.done ? 'bg-good text-white' : 'ring-2 ring-line ring-inset'}`}>{x.done && <Check size={14} strokeWidth={3.5} />}</span><span className={x.done ? 'text-soft' : 'font-medium'}>{x.text}</span></Link></li>))}</ol>
      <Link to="/settings" onClick={close} className="mt-2 inline-flex min-h-11 items-center px-2 text-[15px] font-semibold text-cobalt hover:underline">Reset the demo or start with your own name</Link>
    </>
  )
}

function Notifications({ close }: { close: () => void }) {
  const s = useStore()
  const due = rematches(s).filter((r) => r.isDue)
  const fresh = freshTopics(s).slice(0, 3)
  if (!due.length && !fresh.length) return <p className="py-4 text-center text-soft">Nothing new. Bunk is asleep.</p>
  const row = 'flex items-center gap-3 rounded-ctl p-2 hover:bg-paper'
  return (
    <><p className="mb-2 font-display text-lg font-bold">Bunk has been talking</p>
      <ul className="space-y-1">
        {due.map((r) => <li key={r.topic.id}><Link to={`/play/${r.topic.id}?rematch`} onClick={close} className={row}><BunkFace mood="win" className="size-9" /><span className="text-[15px]"><b>Wants a rematch</b> on {r.topic.title.toLowerCase()}<span className="block text-soft">You first caught this {ago(r.learned.at)}</span></span></Link></li>)}
        {fresh.map((t) => <li key={t.id}><Link to={`/play/${t.id}`} onClick={close} className={row}><BunkFace className="size-9" /><span className="line-clamp-2 text-[15px]"><b>New claim:</b> {t.claim}</span></Link></li>)}
      </ul></>
  )
}

export function Shell() {
  const s = useStore()
  const { pathname } = useLocation()
  const due = rematches(s).filter((r) => r.isDue).length
  const on = (to: string) => (to === '/' ? pathname === '/' : pathname.startsWith(to) || (to === '/courses' && pathname.startsWith('/files')))
  return (
    <div className="screen-only min-h-dvh lg:pl-64">
      <a href="#main" className="fixed top-2 left-2 z-[60] -translate-y-20 rounded-ctl bg-amber px-4 py-2 font-semibold text-ink focus:translate-y-0">Skip to content</a>
      <aside className="dark-surface fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-hidden bg-ink text-white lg:flex">
        <Link to="/" className="flex items-center gap-3 px-5 pt-6 pb-7"><img src="/bunk.svg" alt="" className="size-11" /><span className="font-display text-[19px] leading-[1.05] font-bold">Catch the<br />Backbencher</span></Link>
        <nav aria-label="Main" className="flex flex-col gap-1 px-3">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={play.tap} aria-current={on(n.to) ? 'page' : undefined} className={`relative flex min-h-12 items-center gap-3 rounded-ctl px-3 font-semibold transition-colors ${on(n.to) ? 'text-ink' : 'text-sky hover:bg-white/8 hover:text-white'}`}>
              {on(n.to) && <motion.span layoutId="nav" className="absolute inset-0 rounded-ctl bg-amber" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
              <span className="relative grid w-6 place-items-center">{n.icon ? <n.icon size={21} /> : <img src="/bunk.svg" alt="" className="size-6 rounded-md" />}</span><span className="relative">{n.label}</span>
              {n.to === '/catch' && due > 0 && <span className={`relative ml-auto grid size-6 place-items-center rounded-full text-sm ${on(n.to) ? 'bg-ink text-white' : 'bg-amber text-ink'}`} title={plural(due, 'rematch', 'rematches') + ' due'}>{due}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto">
          <NavLink to="/settings" className={({ isActive }) => `mx-3 mb-2 flex min-h-12 items-center gap-3 rounded-ctl px-3 font-semibold ${isActive ? 'bg-amber text-ink' : 'text-sky hover:bg-white/8 hover:text-white'}`}><Cog size={21} className="mx-[1.5px]" />Profile and settings</NavLink>
          <div className="relative mt-2 h-32 border-t border-white/10 max-[700px]:hidden [@media(max-height:640px)]:hidden"><Bunk mood="sleep" arms={false} className="absolute -bottom-2 left-1/2 h-32 -translate-x-1/2" /></div>
        </div>
      </aside>

      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 lg:hidden" aria-label="Catch the Backbencher, home"><img src="/bunk.svg" alt="" className="size-10" /></Link>
          {s.demo && <Popover label="Demo guide" tone="lg:-ml-2" button={<span className="flex items-center gap-1 px-1 text-[15px] font-semibold"><Sample>Demo</Sample><span className="hidden min-[400px]:inline">What to try</span><ChevronRight size={16} className="rotate-90" /></span>}>{(c) => <DemoGuide close={c} />}</Popover>}
          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <span className="flex items-center gap-1.5 px-2 font-bold tabular-nums" title="Virtual chai points. They can't be bought, sold or cashed in."><ChaiGlass level={0.7} className="h-7 text-navy" />{s.chai}<span className="sr-only">chai points</span></span>
            <button type="button" aria-label={s.sound ? 'Turn sound off' : 'Turn sound on'} aria-pressed={s.sound} onClick={() => { s.setSound(!s.sound); play.pick() }} className="grid size-11 place-items-center rounded-full hover:bg-mist">{s.sound ? <Volume2 size={21} /> : <VolumeX size={21} />}</button>
            <Popover label={due ? `Notifications, ${plural(due, 'rematch', 'rematches')} due` : 'Notifications'} button={<><Bell size={21} />{due > 0 && <span className="absolute top-2 right-2 size-2.5 rounded-full bg-amber ring-2 ring-paper" />}</>}>{(c) => <Notifications close={c} />}</Popover>
            <Link to="/settings" aria-label="Profile and settings" className="ml-1 grid size-10 place-items-center rounded-full bg-cobalt font-bold text-white">{(s.profile.name.trim()[0] ?? '?').toUpperCase()}</Link>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 pt-6 pb-32 sm:px-6 lg:pb-16">
        <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}><Outlet /></motion.div>
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map((n) => (
            <li key={n.to}><NavLink to={n.to} end={n.to === '/'} onClick={play.tap} aria-current={on(n.to) ? 'page' : undefined} className={`relative flex min-h-16 flex-col items-center justify-end gap-0.5 pb-2 text-sm font-semibold ${on(n.to) ? 'text-cobalt' : 'text-soft'}`}>
              {n.icon ? <n.icon size={22} strokeWidth={on(n.to) ? 2.5 : 2} /> : <span className="absolute -top-5 rounded-[18px] bg-white p-1 shadow-lift"><img src="/bunk.svg" alt="" className="size-12" />{due > 0 && <span className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-cobalt text-sm text-white ring-2 ring-white">{due}</span>}</span>}
              {n.short}</NavLink></li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
