import { ArrowRight, Check, Clock3, X } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { Bench, Bunk, BunkFace } from '../components/Bunk.tsx'
import { SeatKey, Seats } from '../components/Semester.tsx'
import { ago, Arcs, btn, Empty, hue, LinkButton, plural, Sample } from '../components/ui.tsx'
import { freshTopics, rematches, useStore, weeksOf, type Attempt } from '../lib/store.ts'
import { GOAL_WEEKS, MIN_GAP_DAYS, weeksKept } from '../lib/weeks.ts'

function Hero() {
  const s = useStore()
  const first = s.profile.name.trim().split(' ')[0] || 'there'
  const topic = freshTopics(s)[0]
  const due = rematches(s).find((r) => r.isDue)
  const course = s.courses.find((c) => c.id === topic?.courseId)
  return (
    <section className="dark-surface relative overflow-hidden rounded-[28px] bg-ink text-white shadow-lift">
      <Arcs className="inset-0 size-full" />
      <div className="relative grid gap-x-4 lg:grid-cols-[1fr_22rem]">
        <div className="p-6 sm:p-9 lg:py-11 lg:pr-2">
          <h1 className="max-w-xl text-[2.05rem] font-extrabold sm:text-5xl">Hey {first}, Bunk thinks he knows everything <span className="text-amber">again.</span></h1>
          {topic ? (
            <>
              <motion.div initial={{ opacity: 0, x: -14, scale: 0.97 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ delay: 0.25, type: 'spring', stiffness: 200, damping: 20 }} className="relative mt-7 max-w-xl rounded-[22px] rounded-br-md bg-white p-5 text-navy sm:p-6">
                <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-soft"><BunkFace className="size-8" />Bunk · bunked {course?.short ?? 'class'} · 5:10 PM</p>
                <p className="mt-3 font-display text-2xl leading-tight font-bold sm:text-[1.75rem]">"{topic.claim}"</p>
              </motion.div>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link to={`/play/${topic.id}`} className={btn('amber', 'lg')}>Is he bluffing? <ArrowRight size={20} /></Link>
                <p className="flex items-center gap-2 text-sky"><Clock3 size={18} />60 seconds · {course?.name}</p>
              </div>
            </>
          ) : due ? (
            <><p className="mt-5 max-w-md text-xl text-sky">You've caught him on everything new. He wants a rematch on {due.topic.title.toLowerCase()}.</p><Link to={`/play/${due.topic.id}?rematch`} className={btn('amber', 'lg', 'mt-6')}>Play the rematch <ArrowRight size={20} /></Link></>
          ) : (
            <><p className="mt-5 max-w-md text-xl text-sky">{s.files.length ? "He's out of claims for now. Give him another file to skim." : "He hasn't seen your slides yet. Upload one PDF and he'll start talking."}</p><Link to="/courses?upload" className={btn('amber', 'lg', 'mt-6')}>Upload a PDF</Link></>
          )}
        </div>
        <div className="relative mx-auto h-48 w-full max-w-88 self-end lg:h-88">
          <Bunk mood={topic ? 'smug' : due ? 'win' : 'sleep'} className="absolute bottom-9 left-1/2 h-44 -translate-x-1/2 lg:bottom-14 lg:h-80" />
          <Bench className="absolute bottom-0 left-1/2 h-12 w-[112%] -translate-x-1/2 lg:h-19" />
        </div>
      </div>
    </section>
  )
}

function Intro() {
  const { introSeen, dismissIntro } = useStore()
  if (introSeen) return null
  const rows = [
    ['Why Bunk exists', 'Slides pile up for 16 weeks and get opened in the last three days.'],
    ['What you do', "He makes a claim about sir's slides. You guess, then finish one line yourself. No prior reading needed."],
    ['What you keep', 'Your own notes by exam week, and the weeks you still remember a month later.'],
  ]
  return (
    <section aria-label="How it works" className="relative rounded-card bg-amber-soft p-5 pr-14 sm:p-6 sm:pr-16">
      <dl className="grid gap-x-8 gap-y-4 md:grid-cols-3">{rows.map(([t, d]) => <div key={t}><dt className="font-display text-lg font-bold">{t}</dt><dd className="mt-0.5 text-amber-ink">{d}</dd></div>)}</dl>
      <button type="button" onClick={dismissIntro} aria-label="Hide this" className="absolute top-2 right-2 grid size-11 place-items-center rounded-full hover:bg-amber/30"><X size={20} /></button>
    </section>
  )
}

function KeptCard() {
  const s = useStore()
  const weeks = weeksOf(s)
  const n = weeksKept(weeks)
  return (
    <section className="card flex flex-col p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-2xl font-bold">Weeks Kept</h2><p className="mt-1 max-w-md text-soft">A week counts when you still get it right {MIN_GAP_DAYS}+ days later, with the files closed.</p></div>
        <p className="font-display text-5xl leading-none font-extrabold tabular-nums">{n}<span className="text-2xl text-soft"> / 16</span></p>
      </div>
      <div className="mt-6"><Seats rows weeks={weeks} /></div><div className="mt-4"><SeatKey states={["kept", "due", "waiting", "empty"]} /></div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5"><p className="text-[15px] text-soft"><b className="text-navy">Weekly activity is not the same as retained learning.</b> Goal: {GOAL_WEEKS} weeks.</p><LinkButton to="/weeks" look="line">See how it's counted</LinkButton></div>
    </section>
  )
}

function Rematches() {
  const s = useStore()
  const list = rematches(s).slice(0, 4)
  return (
    <section className="card p-6">
      <h2 className="text-2xl font-bold">Rematches</h2>
      <p className="mt-1 text-soft">New question, old topic. These are what move Weeks Kept.</p>
      {list.length ? (
        <ul className="mt-4 divide-y divide-line">{list.map((r) => (
          <li key={r.topic.id} className="flex items-center gap-3 py-3"><span className="min-w-0 flex-1"><b className="block truncate">{r.topic.title}</b><span className="text-[15px] text-soft">Week {r.learned.week} · {r.isDue ? 'ready now' : ago(r.due)}</span></span>
            {r.isDue && <Link to={`/play/${r.topic.id}?rematch`} className={btn('cobalt')} aria-label={`Play the rematch on ${r.topic.title}`}>Play</Link>}</li>))}</ul>
      ) : <p className="mt-6 rounded-ctl bg-paper p-4 text-soft">None yet. Bunk comes back 30 days after you first catch him on something.</p>}
    </section>
  )
}

export function ActivityRow({ a, noteId }: { a: Attempt; noteId?: string }) {
  const what = a.mode === 'rematch' ? (a.correct ? 'Won the rematch' : 'Bunk took the rematch') : a.correct ? (a.guess === 'bluff' ? 'Caught the bluff' : 'Spotted that he was right') : 'Bunk got this one past you'
  const body = <><span className={`grid size-8 shrink-0 place-items-center rounded-full ${a.correct ? 'bg-good-soft text-good' : 'bg-mist text-soft'}`}>{a.correct ? <Check size={17} strokeWidth={3} /> : <X size={17} strokeWidth={3} />}</span><span className="min-w-0 flex-1"><b className="block truncate">{a.title}</b><span className="text-[15px] text-soft">{what} · {ago(a.at)}</span></span></>
  return noteId ? <Link to={`/notes/${noteId}`} className="-mx-2 flex items-center gap-3 rounded-ctl p-2 hover:bg-paper">{body}<ArrowRight size={18} className="text-soft" /></Link> : <div className="flex items-center gap-3 py-2">{body}</div>
}

export function Dashboard() {
  const s = useStore()
  const recent = [...s.attempts].filter((a) => a.mode !== 'practice').reverse().slice(0, 5)
  const played = s.attempts.filter((a) => a.mode === 'challenge')
  const count = [
    ['Courses', s.courses.length, '/courses'], ['Files received', s.files.length, '/courses'], ['Challenges completed', played.length, '/catch'],
    ['First guesses that were right', played.filter((a) => a.correct).length, '/catch'], ['Notes created', s.notes.length, '/notes'],
  ] as const
  return (
    <div className="space-y-5 sm:space-y-6">
      <Hero />
      <Intro />
      <div className="grid gap-5 sm:gap-6 xl:grid-cols-[1.75fr_1fr]"><KeptCard /><Rematches /></div>
      <div className="grid gap-5 sm:gap-6 md:grid-cols-[1.35fr_1fr]">
        <section className="card p-6"><h2 className="mb-3 text-2xl font-bold">Recent rounds</h2>
          {recent.length ? recent.map((a) => <ActivityRow key={a.id} a={a} noteId={s.notes.find((n) => n.topicId === a.topicId)?.id} />) : <p className="rounded-ctl bg-paper p-4 text-soft">Your rounds with Bunk show up here.</p>}</section>
        <section className="card p-6"><h2 className="text-2xl font-bold">This semester so far</h2><p className="mt-1 text-soft">What you've done. What you've kept is above.</p>
          <ul className="mt-3 divide-y divide-line">{count.map(([l, n, to]) => <li key={l}><Link to={to} className="flex min-h-12 items-center justify-between gap-3 hover:text-cobalt"><span>{l}</span><b className="font-display text-xl tabular-nums">{n}</b></Link></li>)}</ul></section>
      </div>
      <section>
        <div className="mb-3 flex items-end justify-between gap-3"><h2 className="text-2xl font-bold">Courses {s.demo && <Sample />}</h2><Link to="/courses" className="flex min-h-11 items-center font-semibold text-cobalt hover:underline">All courses</Link></div>
        {s.courses.length ? <CourseGrid /> : <Empty title="No courses yet">Add one, drop in a PDF, and Bunk gets to work.<br /><LinkButton to="/courses">Add a course</LinkButton></Empty>}
      </section>
    </div>
  )
}

export function CourseGrid() {
  const s = useStore()
  const fresh = freshTopics(s)
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{s.courses.map((c) => {
      const files = s.files.filter((f) => f.courseId === c.id).length
      const notes = s.notes.filter((n) => n.courseId === c.id).length
      const open = fresh.filter((t) => t.courseId === c.id).length
      return (
        <li key={c.id}><Link to={`/courses/${c.id}`} className="card relative flex h-full flex-col overflow-hidden p-5 pl-8 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift">
          <span className={`absolute inset-y-0 left-0 w-3.5 ${hue[c.hue].spine}`} /><span className="absolute inset-y-3 left-[5px] w-1 bg-[repeating-linear-gradient(to_bottom,rgb(255_255_255/.7)_0_7px,transparent_7px_15px)]" />
          <span className="text-[15px] text-soft">{c.code || 'Course'}</span><b className="mt-0.5 font-display text-xl leading-tight">{c.name}</b><span className="mt-2 text-[15px] text-soft">{plural(files, 'file')} · {plural(notes, 'note')}</span>
          <span className={`mt-auto pt-4 text-[15px] font-semibold ${open ? 'text-cobalt' : 'text-soft'}`}>{open ? `${plural(open, 'new claim')} from Bunk` : 'All caught up'}</span></Link></li>
      )
    })}</ul>
  )
}
