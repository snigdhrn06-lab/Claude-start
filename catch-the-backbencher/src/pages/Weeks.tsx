import { Check, Minus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SeatKey, Seats, stateName } from '../components/Semester.tsx'
import { ago, day, Empty, hue, LinkButton, PageHead, Pill, plural, Sample } from '../components/ui.tsx'
import { learnedOf, rematches, useStore, weeksOf, type StoredCheck } from '../lib/store.ts'
import { checkVerdict, currentWeek, daysBetween, GOAL_WEEKS, latestCounted, MIN_GAP_DAYS, weeksKept } from '../lib/weeks.ts'

const outcome = (c: StoredCheck) => { const v = checkVerdict(c); return v === 'early' ? 'early' : v === 'open-files' ? 'open' : c.correct ? 'right' : 'wrong' }
const mark = { right: { t: 'Still right', c: 'bg-good text-white', i: <Check size={13} strokeWidth={4} /> }, wrong: { t: 'Forgot', c: 'bg-bad text-white', i: <X size={13} strokeWidth={4} /> }, early: { t: 'Too early to count', c: 'bg-white text-soft ring-2 ring-inset ring-soft', i: <Minus size={13} strokeWidth={4} /> }, open: { t: 'Left the tab, not counted', c: 'bg-white text-soft ring-2 ring-inset ring-soft', i: <Minus size={13} strokeWidth={4} /> } }

export function Weeks() {
  const s = useStore()
  useEffect(() => s.visitWeeks(), []) // eslint-disable-line
  const now = new Date()
  const weeks = weeksOf(s, now)
  const kept = weeksKept(weeks)
  const cur = currentWeek(s.profile.semesterStart, now)
  const learned = learnedOf(s)
  const [pick, setPick] = useState(() => weeks.find((w) => w.state === 'due')?.week ?? weeks.find((w) => w.learned.length)?.week ?? 1)
  const sel = weeks[pick - 1]
  const title = (id: string) => s.attempts.find((a) => a.topicId === id)?.title ?? 'Topic'
  const latest = learned.map((l) => ({ l, c: latestCounted(l.topicId, s.checks) }))
  const checked = latest.filter((x) => x.c)
  const still = checked.filter((x) => x.c!.correct).length
  const history = [...s.checks].sort((a, b) => b.at.localeCompare(a.at))
  const due = rematches(s, now)
  const span = Math.max(60, ...s.checks.map((c) => daysBetween(c.learnedAt, c.at) + 5))
  const pct = (d: number) => `${(Math.min(d, span) / span) * 100}%`
  const rows = learned.map((l) => ({ l, checks: s.checks.filter((c) => c.topicId === l.topicId), age: daysBetween(l.at, now.toISOString()) }))
  const firstRight = s.attempts.filter((a) => a.mode === 'challenge' && a.correct).length

  return (
    <>
      <PageHead title="Weeks Kept" sub={`How many of the semester's 16 weeks you can still answer for, ${MIN_GAP_DAYS}+ days after you first caught them, with the files closed.`} />
      <section className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <p className="font-display text-7xl leading-none font-extrabold tabular-nums sm:text-8xl">{kept}<span className="text-3xl text-soft"> of 16 kept</span></p>
          <p className="max-w-xs text-soft">Week {cur} now. The goal is {GOAL_WEEKS}. {kept >= GOAL_WEEKS ? "You're there." : `${plural(GOAL_WEEKS - kept, 'week')} to go.`} {s.demo && <Sample>Sample history</Sample>}</p></div>
        <div className="mt-7"><Seats weeks={weeks} onPick={setPick} picked={pick} /></div><div className="mt-4"><SeatKey /></div>
        <div className="mt-6 rounded-card bg-paper p-5" aria-live="polite">
          <h2 className="text-xl font-bold">Week {pick}: {stateName[sel.state].toLowerCase()}</h2>
          {sel.learned.length ? <ul className="mt-2 divide-y divide-line">{sel.learned.map((l) => { const c = latestCounted(l.topicId, s.checks); const d = due.find((r) => r.topic.id === l.topicId); return (
            <li key={l.topicId} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span className="font-medium">{title(l.topicId)}</span><span className="flex flex-wrap items-center gap-2 text-[15px] text-soft">{c && <Pill tone={c.correct ? 'good' : 'bad'}>{c.correct ? 'Still right' : 'Forgot'} on {day(c.at)}</Pill>}{d?.isDue ? <LinkButton to={`/play/${l.topicId}?rematch`}>Play the rematch</LinkButton> : d ? `Rematch ${ago(d.due)}` : null}</span></li>) })}</ul>
            : <p className="mt-1 text-soft">{sel.state === 'future' ? "This week hasn't happened yet." : 'You caught nothing from this week. That costs you nothing, and its claims are still waiting in Catch Bunk.'}</p>}
        </div>
      </section>

      <section className="mt-6 overflow-hidden rounded-card bg-navy text-white"><div className="p-6 sm:p-8"><h2 className="text-2xl font-bold sm:text-3xl">Weekly activity is not the same as retained learning.</h2>
        <div className="mt-5 grid gap-6 md:grid-cols-2"><div><h3 className="text-lg font-bold text-sky">Activity: what you did</h3><p className="mt-1">{plural(learned.length, 'challenge')} played, {firstRight} right first time, {plural(s.notes.length, 'note')} written. A night of cramming could lift all of these.</p></div>
          <div className="md:border-l md:border-white/20 md:pl-6"><h3 className="text-lg font-bold text-amber">Retention: what stayed</h3><p className="mt-1">{checked.length ? <>{still} of the {plural(checked.length, 'topic')} tested after {MIN_GAP_DAYS}+ days are still right.</> : <>Nothing is old enough to test yet. The first rematch comes 30 days after your first catch.</>} Cramming can't move this.</p></div></div></div></section>

      {learned.length === 0 ? <div className="mt-6"><Empty title="Nothing to remember yet">Catch Bunk once and the 30-day clock starts.<br /><LinkButton to="/catch">Catch a bluff</LinkButton></Empty></div> : <>
        <section className="card mt-6 p-6 sm:p-8"><h2 className="text-2xl font-bold">What happened to each topic</h2><p className="mt-1 text-soft">Each line starts the day you first caught the topic. Checks count only to the right of day {MIN_GAP_DAYS}.</p>
          <div className="mt-5"><div className="relative ml-0 sm:ml-44">
            <div className="relative h-6 text-sm text-soft" aria-hidden>{[0, 21, 30, 60].filter((d) => d <= span).map((d) => <span key={d} className={`absolute whitespace-nowrap ${d ? '-translate-x-1/2' : ''} ${d === 21 ? 'font-bold text-navy' : ''} ${d === 60 && span < 63 ? '!-translate-x-full' : ''}`} style={{ left: pct(d) }}>{d === 0 ? 'Day 0' : d}</span>)}</div>
            <span className="pointer-events-none absolute top-6 bottom-0 border-l-[1.5px] border-dashed border-soft" style={{ left: pct(MIN_GAP_DAYS) }} />
            <ul>{rows.map(({ l, checks, age }) => (
              <li key={l.topicId} className="relative py-1.5"><p className="relative z-[1] w-fit max-w-full truncate bg-white pr-2 text-[15px] font-medium sm:absolute sm:top-1/2 sm:-left-44 sm:w-40 sm:-translate-y-1/2" title={title(l.topicId)}>{title(l.topicId)}</p>
                <div className="relative h-7"><span className="absolute top-1/2 left-0 h-[2px] -translate-y-1/2 bg-sky" style={{ width: pct(age) }} /><span className="absolute top-1/2 left-0 size-3 -translate-y-1/2 rounded-full bg-cobalt ring-2 ring-white" />
                  {checks.map((c) => { const o = mark[outcome(c)]; const d = daysBetween(c.learnedAt, c.at); return <span key={c.id} tabIndex={0} aria-label={`${o.t}, day ${d}`} className={`group absolute top-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ring-offset-2 ${o.c}`} style={{ left: pct(d) }}>{o.i}<span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 hidden -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1 text-sm whitespace-nowrap text-white group-hover:block group-focus:block">{o.t}, day {d}</span></span> })}</div></li>))}</ul></div>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[15px] text-soft">{(['right', 'wrong', 'early'] as const).map((k) => <li key={k} className="flex items-center gap-1.5"><span className={`grid size-5 place-items-center rounded-full ${mark[k].c}`}>{mark[k].i}</span>{mark[k].t}</li>)}</ul></div></section>

        <div className="mt-6 grid gap-6 *:min-w-0 lg:grid-cols-[1fr_1.4fr]">
          <section className="card p-6"><h2 className="text-2xl font-bold">By course</h2><p className="mt-1 text-soft">Topics still right, out of those tested after {MIN_GAP_DAYS}+ days.</p>
            <ul className="mt-5 space-y-4">{s.courses.map((c) => { const mine = checked.filter((x) => x.l.courseId === c.id); const ok = mine.filter((x) => x.c!.correct).length; return (
              <li key={c.id}><div className="flex justify-between gap-2"><span className="font-medium">{c.name}</span><span className="text-soft tabular-nums">{mine.length ? `${ok} of ${mine.length}` : 'none tested yet'}</span></div>
                <div className="mt-1.5 flex gap-0.5" aria-hidden>{mine.length ? mine.map((x, i) => <span key={i} className="h-3 flex-1 first:rounded-l-[4px] last:rounded-r-[4px]" style={{ background: i < ok ? hue.cobalt.dot : '#d3ddf7' }} />) : <span className="h-3 flex-1 rounded-[4px] ring-1 ring-line ring-inset" />}</div></li>) })}</ul></section>
          <section className="card p-6"><h2 className="text-2xl font-bold">Rematch history</h2>
            {history.length ? <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-[15px]"><thead className="text-soft"><tr className="border-b border-line [&>th]:py-2 [&>th]:pr-3 [&>th]:font-semibold"><th>Topic</th><th>Played</th><th>Days since</th><th>Result</th></tr></thead><tbody>{history.map((c) => { const o = outcome(c); return <tr key={c.id} className="border-b border-line/70 last:border-0 [&>td]:py-2.5 [&>td]:pr-3"><td className="font-medium">{c.title}</td><td className="whitespace-nowrap">{day(c.at)}</td><td className="tabular-nums">{daysBetween(c.learnedAt, c.at)}</td><td><Pill tone={o === 'right' ? 'good' : o === 'wrong' ? 'bad' : 'mist'}>{o === 'right' ? 'Still right' : o === 'wrong' ? 'Forgot' : 'Not counted'}</Pill></td></tr> })}</tbody></table></div> : <p className="mt-3 rounded-ctl bg-paper p-4 text-soft">No rematches yet. {due[0] && `The first is ${ago(due[0].due)}.`}</p>}</section></div></>}

      <section className="mt-6 rounded-card bg-mist p-6"><h2 className="text-xl font-bold">The exact rule</h2>
        <p className="mt-2 max-w-3xl">Bunk comes back 30 days after you first catch him on a topic, with a question you haven't seen. If you answer correctly {MIN_GAP_DAYS} or more days on, without leaving the tab, that topic is still right. A week is kept when more than half of its tested topics are still right on their latest test. Get one wrong and he asks again a week later.</p>
        <p className="mt-2 max-w-3xl text-soft">What it can't see: the app closes its own files and notices if you switch tabs. It can't tell if your notebook is open on the desk.</p></section>
    </>
  )
}
