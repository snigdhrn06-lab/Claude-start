import { ArrowRight, Check, EyeOff, FileText, Flag, Volume2, VolumeX, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Bench, Bunk, type Mood } from '../components/Bunk.tsx'
import { Seats } from '../components/Semester.tsx'
import { SlideCard, SourceModal } from '../components/Source.tsx'
import { Arcs, btn, Button, ChaiGlass, day, Empty, LinkButton, Modal, plural, Sample } from '../components/ui.tsx'
import { VisualBlock } from '../components/Visuals.tsx'
import { deckById } from '../content/slides.ts'
import type { Question, Topic, Verdict } from '../content/types.ts'
import { completeLine, grade, type Grade } from '../lib/grade.ts'
import { play } from '../lib/sound.ts'
import { allTopics, freshTopics, isPulled, PULL_AT, rematches, reportCount, useStore, weeksOf, type Mode } from '../lib/store.ts'
import { DAY, MIN_GAP_DAYS, REMATCH_DAYS, weeksKept } from '../lib/weeks.ts'

type Step = 'guess' | 'think' | 'reveal' | 'line' | 'done'
const STEPS = ['Guess', 'Reveal', 'Finish the line', 'Done']

export function Play() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const s = useStore()
  // Decide once what kind of round this is, so saving it halfway through does not change the rules.
  const [setup] = useState(() => {
    const st = useStore.getState()
    const topic = allTopics(st).find((t) => t.id === id)
    if (!topic) return null
    const played = st.attempts.some((a) => a.topicId === id && a.mode === 'challenge')
    const due = rematches(st).some((r) => r.isDue && r.topic.id === id)
    const mode: Mode = !played ? 'challenge' : due && params.has('rematch') ? 'rematch' : 'practice'
    return { topic, mode, pulled: isPulled(topic, st), keptBefore: weeksOf(st) }
  })
  if (!setup || setup.pulled)
    return <div className="mx-auto max-w-xl px-4 pt-20"><Empty mood="think" title={setup ? 'This claim was pulled' : "Bunk can't remember this one"}>{setup ? "It's been reported and is waiting for review." : 'The claim may have been removed with its file.'}<br /><LinkButton to="/catch">Find another</LinkButton></Empty></div>
  return <Round key={s.profile.semesterStart + id} {...setup} />
}

function Claim({ q, revealed, className = '' }: { q: Question; revealed: boolean; className?: string }) {
  const i = q.strike ? q.claim.indexOf(q.strike) : -1
  if (!revealed || i < 0) return <p className={className}>"{q.claim}"</p>
  return <p className={className}>"{q.claim.slice(0, i)}<s className="strike-draw box-decoration-clone text-soft no-underline">{q.strike}</s>{q.claim.slice(i + q.strike!.length)}"</p>
}

function Round({ topic, mode, keptBefore }: { topic: Topic; mode: Mode; keptBefore: ReturnType<typeof weeksOf> }) {
  const s = useStore()
  const nav = useNavigate()
  const still = useReducedMotion()
  const q: Question = mode === 'rematch' ? topic.rematch : topic
  const [step, setStep] = useState<Step>('guess')
  const [guess, setGuess] = useState<Verdict | null>(null)
  const [bet, setBet] = useState<1 | 2 | 5>(2)
  const [left, setLeft] = useState(false)
  const [source, setSource] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [chaiBefore] = useState(s.chai)
  const [noteId, setNoteId] = useState<string>()
  const started = useRef(Date.now())
  const [seconds, setSeconds] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const right = guess === q.truth
  const course = s.courses.find((c) => c.id === topic.courseId)
  const file = s.files.find((f) => f.id === topic.fileId)
  const deck = deckById(topic.fileId)
  const place = `${deck ? 'Slide' : 'Page'} ${q.page}`

  // A rematch only counts with the files closed. We can see this tab, not the student's desk.
  useEffect(() => {
    if (mode !== 'rematch' || step !== 'guess') return
    const f = () => { if (document.hidden) setLeft(true) }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [mode, step])

  const submit = useCallback(() => {
    if (!guess || step !== 'guess') return
    setStep('think')
    play.lock()
  }, [guess, step])

  const saved = useRef(false)
  useEffect(() => {
    if (step !== 'think') return
    const t = setTimeout(() => {
      if (!saved.current) {
        saved.current = true
        const secs = Math.max(1, Math.round((Date.now() - started.current) / 1000))
        setSeconds(secs)
        const st = useStore.getState()
        st.recordAttempt(topic, { mode, guess: guess!, correct: right, bet: mode === 'practice' ? 0 : bet, seconds: secs })
        if (mode === 'rematch') st.recordCheck(topic, right, !left)
      }
      setStep('reveal')
      play.stamp()
      if (right) play.right(); else play.wrong()
    }, still ? 250 : 950)
    return () => clearTimeout(t)
  }, [step, still]) // eslint-disable-line

  useEffect(() => {
    if (step === 'guess' || step === 'think') return
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (step !== 'line') heading.current?.focus({ preventScroll: true })
  }, [step])

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (step !== 'guess' || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
      const k = e.key.toLowerCase()
      if (k === 's' || k === 'b') { setGuess(k === 's' ? 'sahi' : 'bluff'); play.pick() }
      else if ((k === '1' || k === '2' || k === '5') && mode !== 'practice') { setBet(+k as 1 | 2 | 5); play.chai(+k) }
      else if (k === 'enter' && !(e.target as HTMLElement).closest('button,a')) submit()
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [step, submit, mode])

  const finish = (line: string) => {
    setNoteId(s.saveNote(topic, line))
    setSeconds(Math.max(1, Math.round((Date.now() - started.current) / 1000)))
    setStep('done')
    play.done()
  }
  const afterReveal = () => {
    if (mode === 'rematch') { setStep('done'); play.done() } else { setStep('line'); play.swish() }
  }

  const mood: Mood = step === 'guess' ? 'smug' : step === 'think' ? 'think' : step === 'line' ? 'idle' : right ? (q.truth === 'bluff' ? 'caught' : 'idle') : 'win'
  const verdict = right ? (q.truth === 'bluff' ? 'Caught him!' : 'Yes, he was right') : q.truth === 'bluff' ? 'He got that one past you' : 'He actually knew this one'
  const comment = right
    ? q.truth === 'bluff' ? 'Okay okay. I may have been asleep for that part.' : 'See? Even I listen sometimes.'
    : q.truth === 'bluff' ? 'Said it with full confidence, no? Works every time.' : 'Nobody ever believes me when I am right.'
  const stage = step === 'done' ? 3 : step === 'line' ? 2 : step === 'reveal' ? 1 : 0
  const shown = mode === 'rematch' ? STEPS.filter((_, i) => i !== 2) : STEPS
  const pos = mode === 'rematch' && stage === 3 ? 2 : stage

  return (
    <div className="dark-surface relative flex min-h-dvh flex-col overflow-x-clip bg-ink text-white">
      <Arcs className="inset-0 size-full opacity-80" />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center gap-3 px-3 pt-3 sm:px-6 sm:pt-5">
        <button type="button" onClick={() => nav(-1)} aria-label="Leave this round" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/12"><X size={24} /></button>
        <ol className="flex flex-1 gap-1.5 sm:mx-auto sm:max-w-md" aria-label="Steps">{shown.map((n, i) => (
          <li key={n} className="flex-1" aria-current={i === pos ? 'step' : undefined}><span className="block h-1.5 overflow-hidden rounded-full bg-white/18"><motion.span className="block h-full rounded-full bg-amber" initial={false} animate={{ width: i <= pos ? '100%' : '0%' }} transition={{ duration: 0.4 }} /></span><span className={`mt-1 hidden text-sm sm:block ${i === pos ? 'font-semibold' : 'text-sky'}`}>{n}</span></li>))}</ol>
        <span className="flex items-center gap-1.5 font-bold tabular-nums" title="Virtual chai points"><ChaiGlass level={0.7} className="h-7" /><motion.span key={s.chai} initial={{ scale: 1.5, color: '#ffb51f' }} animate={{ scale: 1, color: '#ffffff' }}>{s.chai}</motion.span></span>
        <button type="button" onClick={() => { s.setSound(!s.sound); play.pick() }} aria-label={s.sound ? 'Turn sound off' : 'Turn sound on'} aria-pressed={s.sound} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/12">{s.sound ? <Volume2 size={21} /> : <VolumeX size={21} />}</button>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-4 pb-8 sm:px-6">
        {(step === 'guess' || step === 'think') && (
          <div className="grid flex-1 items-center gap-x-10 lg:grid-cols-[23rem_1fr]">
            <BunkOnBench mood={mood} />
            <div className="relative -mt-1 lg:mt-0">
              <motion.div initial={{ opacity: 0, scale: 0.92, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 20, delay: 0.1 }} className="relative rounded-[24px] bg-white p-5 text-navy shadow-pop sm:p-8">
                <span className="absolute -top-2.5 left-1/2 size-6 -translate-x-1/2 rotate-45 rounded-[5px] bg-white lg:top-1/2 lg:-left-2.5 lg:translate-x-0 lg:-translate-y-1/2" />
                <p className="relative text-[15px] font-semibold text-soft">Bunk · bunked {course?.short ?? 'class'} · 5:10 PM{topic.origin === 'rules' && ' · no-AI bluff'}</p>
                <p className="relative mt-2 text-lg text-soft">{mode === 'rematch' ? "It's been a while. Bet you've forgotten." : topic.brag}</p>
                <h1 className="relative mt-1.5 text-[1.7rem] leading-[1.15] font-extrabold sm:text-4xl">"{q.claim}"</h1>
              </motion.div>

              <div className={`mt-6 transition-opacity ${step === 'think' ? 'pointer-events-none opacity-60' : ''}`} inert={step === 'think'}>
                <div className="grid grid-cols-2 gap-3 sm:gap-4" role="group" aria-label="Your call">
                  {(['sahi', 'bluff'] as const).map((v) => {
                    const on = guess === v
                    return (
                      <motion.button key={v} type="button" aria-pressed={on} onClick={() => { setGuess(v); play.pick() }} whileTap={{ scale: 0.96 }} animate={{ y: on ? 3 : 0, scale: guess && !on ? 0.97 : 1 }} transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                        className={`relative rounded-[20px] px-3 py-4 text-center transition-[box-shadow,background-color,opacity] sm:py-5 ${v === 'sahi' ? 'bg-white text-cobalt' : 'bg-amber text-ink'} ${on ? 'shadow-none ring-4 ring-cobalt-2 ring-offset-4 ring-offset-ink' : v === 'sahi' ? 'shadow-[0_6px_0_#9db4ee]' : 'shadow-[0_6px_0_#c07c00]'} ${guess && !on ? 'opacity-70' : ''}`}>
                        <span className="block font-display text-3xl font-extrabold sm:text-4xl">{v === 'sahi' ? 'Sahi' : 'Bluff!'}</span><span className="text-[15px] font-medium">{v === 'sahi' ? "He's right" : "He's making it up"}</span>
                        {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-2 -right-2 grid size-8 place-items-center rounded-full bg-cobalt text-white ring-3 ring-ink"><Check size={18} strokeWidth={3.5} /></motion.span>}
                      </motion.button>
                    )
                  })}
                </div>
                {mode !== 'practice' && (
                  <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2"><span id="bet"><b>How sure are you?</b> <span className="text-sky">Bet chai points</span></span>
                    <div className="flex gap-2" role="group" aria-labelledby="bet">{([1, 2, 5] as const).map((n) => (
                      <motion.button key={n} type="button" aria-label={plural(n, 'chai point')} aria-pressed={bet === n} onClick={() => { setBet(n); play.chai(n) }} whileTap={{ scale: 0.92 }} className={`flex min-h-13 items-center gap-1.5 rounded-ctl px-3.5 font-display text-xl font-bold transition-colors ${bet === n ? 'bg-white text-navy' : 'bg-white/10 hover:bg-white/18'}`}><ChaiGlass level={{ 1: 0.3, 2: 0.55, 5: 0.95 }[n]} className="h-8" />{n}</motion.button>))}</div></div>
                )}
                <button type="button" disabled={!guess} onClick={submit} className={btn('amber', 'lg', 'mt-6 w-full sm:w-auto sm:min-w-56')}>{step === 'think' ? 'Checking the slide…' : guess ? 'Lock it in' : 'Pick one first'}</button>
                <p className="mt-4 text-[15px] text-sky">
                  {mode === 'rematch' ? left ? <span className="flex items-start gap-2 text-amber"><EyeOff size={19} className="mt-0.5 shrink-0" />You left this tab, so this round is practice. No harm done. The one that counts comes back in a week.</span> : <span className="flex items-start gap-2"><EyeOff size={19} className="mt-0.5 shrink-0" />Files closed. Answer from your head and stay on this tab, or the round won't count towards Weeks Kept.</span>
                    : mode === 'practice' ? "You've caught this one before, so it's just practice. No chai, no change to Weeks Kept."
                    : <>No idea? Guess. Guessing first helps you remember, even when you're wrong.<span className="hidden lg:inline"> Keys: S, B, 1, 2, 5, Enter.</span></>}
                </p>
              </div>
            </div>
          </div>
        )}

        {step === 'reveal' && (
          <div className="grid items-start gap-x-10 gap-y-5 py-2 lg:grid-cols-[21rem_1fr]">
            <div className="lg:sticky lg:top-6">
              <div className="flex items-end gap-3 lg:block">
                <div className="w-32 shrink-0 lg:w-full"><BunkOnBench mood={mood} small /></div>
                <div className="lg:mt-5"><motion.h1 ref={heading} tabIndex={-1} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-extrabold outline-none sm:text-4xl">{verdict}</motion.h1>
                  <p className="mt-1.5 text-sky">Bunk: "{comment}"</p></div></div>
              {mode !== 'practice' && <p className="mt-3 flex items-center gap-2 font-semibold"><ChaiGlass level={0.7} className="h-7" />{right ? `+${bet} chai` : s.chai < chaiBefore ? `−${chaiBefore - s.chai} chai` : 'Your glass was empty, so nothing lost'}</p>}
              {!right && bet === 5 && mode !== 'practice' && <p className="mt-2 text-sky">You were sure, and that helps: a mistake you were confident about sticks better once it's fixed.</p>}
              {topic.classTotal && mode === 'challenge' && <p className="mt-3 text-[15px] text-sky">{topic.classTotal[0] + (right ? 1 : 0)} of {topic.classTotal[1] + 1} in class called this right. <Sample night>Sample total</Sample></p>}
            </div>
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.35 }} className="rounded-[24px] bg-white p-5 text-navy shadow-pop sm:p-8">
              <div className="relative pr-24 sm:pr-32"><Claim q={q} revealed className="text-lg font-medium" /><Stamp kind={q.truth} /></div>
              <div className="mt-5 border-t border-line pt-5"><h2 className="text-[1.55rem] leading-snug font-bold sm:text-3xl">{q.correct}</h2>
                {q.donkey && <p className="mt-4 rounded-ctl bg-amber-soft px-4 py-3 text-lg text-amber-ink"><b>Donkey version:</b> {q.donkey}</p>}</div>
              <div className={`mt-6 grid gap-6 ${topic.visual && mode !== 'rematch' ? 'md:grid-cols-2' : ''}`}>
                <div><p className="mb-2 flex items-center gap-2 font-semibold"><FileText size={18} className="text-cobalt" />{place}, {file?.title ?? file?.name ?? 'removed file'}</p>
                  {deck ? <button type="button" onClick={() => setSource(true)} className="block w-full text-left transition-transform hover:-translate-y-0.5" aria-label={`Open ${place}`}><SlideCard compact slide={deck.slides[q.page - 1]} no={q.page} total={deck.slides.length} quote={q.quote} /></button>
                    : <blockquote className="rounded-lg border-l-[3px] border-amber bg-paper p-4"><mark className="mark-sweep box-decoration-clone bg-transparent text-inherit">{q.quote}</mark></blockquote>}
                  <button type="button" onClick={() => setSource(true)} className={btn('ghost', 'md', 'mt-1 -ml-3')}>Open the full {deck ? 'slide' : 'page'}</button></div>
                {topic.visual && mode !== 'rematch' && <VisualBlock v={topic.visual} />}
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                <button type="button" className={btn('amber', 'lg', 'w-full sm:w-auto')} onClick={afterReveal}>{mode === 'rematch' ? 'See what it changed' : 'Now finish the line'} <ArrowRight size={20} /></button>
                <button type="button" className={btn('ghost', 'md', 'text-soft')} onClick={() => setReporting(true)}><Flag size={17} />{s.reports[topic.id] ? 'Reported' : 'Something off? Report it'}</button></div>
            </motion.div>
          </div>
        )}

        {step === 'line' && <LineStep topic={topic} initial={s.notes.find((n) => n.topicId === topic.id)?.line ?? ''} onDone={finish} />}
        {step === 'done' && <Done {...{ topic, mode, right, seconds, noteId, keptBefore, left, chaiBefore, heading }} />}
      </main>

      {source && <SourceModal fileId={topic.fileId} page={q.page} quote={q.quote} onClose={() => setSource(false)} />}
      {reporting && <ReportModal topic={topic} onClose={() => setReporting(false)} />}
    </div>
  )
}

const BunkOnBench = ({ mood, small }: { mood: Mood; small?: boolean }) => (
  <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 18 }} className={`relative mx-auto w-full ${small ? 'h-32 lg:h-64' : 'h-44 max-w-76 sm:h-56 lg:h-110 lg:max-w-none'}`}>
    <Bunk mood={mood} className={`absolute left-1/2 -translate-x-1/2 ${small ? 'bottom-5 h-28 lg:bottom-9 lg:h-56' : 'bottom-8 h-38 sm:h-50 lg:bottom-16 lg:h-94'}`} />
    <Bench className={`absolute bottom-0 left-0 w-full ${small ? 'h-7 lg:h-13' : 'h-11 lg:h-22'}`} />
  </motion.div>
)

const Stamp = ({ kind }: { kind: Verdict }) => (
  <motion.span initial={{ scale: 2.6, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 1, rotate: -11 }} transition={{ type: 'spring', stiffness: 480, damping: 22 }} className={`absolute -top-1 -right-1 rounded-lg border-4 px-2.5 py-1 font-display text-2xl font-extrabold sm:text-3xl ${kind === 'bluff' ? 'border-bad text-bad' : 'border-good text-good'}`}>{kind === 'bluff' ? 'BLUFF' : 'SAHI'}</motion.span>
)

function LineStep({ topic, initial, onDone }: { topic: Topic; initial: string; onDone: (line: string) => void }) {
  const c = topic.cloze
  const [text, setText] = useState('')
  const [g, setG] = useState<Grade | null>(null)
  const [tries, setTries] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.focus(), [])
  const check = () => {
    const r = grade(text, c)
    setG(r)
    if (r === 'match') play.right(); else { play.tap(); ref.current?.focus(); if (r !== 'empty') setTries((t) => t + 1) }
  }
  const gap = /^[.,;:]/.test(c.after)
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-4">
      <motion.form initial={{ opacity: 0, y: 24, rotate: -0.6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} onSubmit={(e) => { e.preventDefault(); if (g === 'match') onDone(text); else check() }} className="torn ruled rounded-b-[22px] pt-9 pr-5 pb-8 pl-16 text-navy sm:pr-10 sm:pl-20">
        <h1 className="text-xl font-bold text-soft">Finish the line. This one goes in your notes.</h1>
        <label className="mt-6 block font-display text-[1.6rem] leading-[1.55] font-bold sm:text-4xl sm:leading-[1.5]">
          {c.before}{' '}
          <span className="relative inline-block max-w-full align-baseline">
            <input ref={ref} value={text} readOnly={g === 'match'} onChange={(e) => { setText(e.target.value); setG(null) }} aria-label="The missing idea" aria-describedby="line-help" autoComplete="off" autoCapitalize="off" maxLength={120} placeholder="your words" className={`w-[15rem] max-w-full border-b-4 bg-amber-soft/70 px-2 font-hand font-bold text-cobalt outline-none placeholder:font-normal placeholder:text-soft/50 focus:bg-amber-soft sm:w-88 ${g === 'match' ? 'border-good' : g && g !== 'empty' ? 'border-amber' : 'border-cobalt'}`} />
          </span>{gap ? '' : ' '}{c.after}
        </label>
        <div id="line-help" aria-live="polite" className="mt-6 min-h-20 text-lg">
          <AnimatePresence mode="wait">
            <motion.div key={`${g}-${tries}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              {!g && tries === 0 && <p className="text-soft">Your own words are fine. Hint: {c.hint}</p>}
              {!g && tries > 0 && <p className="text-soft">Have another go.</p>}
              {g === 'empty' && <p>Put something in the gap first. A rough guess is fine.</p>}
              {g === 'match' && <p className="font-semibold text-good"><Check className="mr-1 inline" strokeWidth={3.5} size={20} />That's the idea. {text.trim().toLowerCase() !== c.answer.toLowerCase() && <span className="font-medium text-soft">The slide would say "{c.answer}".</span>}</p>}
              {(g === 'miss' || g === 'close') && <><p>{g === 'close' ? <><b>Close.</b> You've got the right word, but check which way round it goes.</> : <><b>Not quite it.</b> {tries === 1 ? c.hint : ''}</>}</p>
                {tries >= 2 && <p className="mt-1">The missing idea is <b>{c.answer}</b>. Write it your way, or keep yours if you meant the same thing.</p>}</>}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="submit" className={btn('cobalt', 'lg')}>{g === 'match' ? 'Save to my notes' : 'Check it'}</button>
          {g !== 'match' && tries >= 2 && text.trim() && <Button look="line" size="lg" onClick={() => onDone(text)}>I meant the same, save mine</Button>}
        </div>
        {initial && <p className="mt-4 text-[15px] text-soft">Your note already says "{initial}". Saving replaces it.</p>}
      </motion.form>
    </div>
  )
}

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 34 }, (_, i) => ({ x: (Math.random() - 0.5) * 760, y: -140 - Math.random() * 300, r: Math.random() * 540, c: ['#ffb51f', '#4f7df3', '#fff1cc', '#a9c4ff'][i % 4], d: Math.random() * 0.15, w: 7 + Math.random() * 7 })), [])
  if (useReducedMotion()) return null
  return <div className="pointer-events-none absolute top-1/3 left-1/2" aria-hidden>{bits.map((b, i) => <motion.span key={i} className="absolute rounded-[2px]" style={{ width: b.w, height: b.w * 0.6, background: b.c }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: b.x, y: [0, b.y, 420], rotate: b.r, opacity: [1, 1, 0] }} transition={{ duration: 1.9, delay: b.d, ease: 'easeOut', times: [0, 0.35, 1] }} />)}</div>
}

function Done({ topic, mode, right, seconds, noteId, keptBefore, left, chaiBefore, heading }: { topic: Topic; mode: Mode; right: boolean; seconds: number; noteId?: string; keptBefore: ReturnType<typeof weeksOf>; left: boolean; chaiBefore: number; heading: React.RefObject<HTMLHeadingElement | null> }) {
  const s = useStore()
  const now = weeksOf(s)
  const before = weeksKept(keptBefore), after = weeksKept(now)
  const popped = now.filter((w, i) => w.state === 'kept' && keptBefore[i].state !== 'kept').map((w) => w.week)
  const note = s.notes.find((n) => n.id === noteId)
  const nextDue = rematches(s).find((r) => r.isDue)
  const next = freshTopics(s)[0]
  const go = mode === 'rematch' && nextDue ? { to: `/play/${nextDue.topic.id}?rematch`, l: 'Next rematch' } : next ? { to: `/play/${next.id}`, l: 'Next bluff' } : nextDue ? { to: `/play/${nextDue.topic.id}?rematch`, l: 'Play a rematch' } : null
  const played = s.attempts.filter((a) => a.mode === 'challenge')
  const back = day(new Date(Date.now() + REMATCH_DAYS * DAY).toISOString())
  const title = mode !== 'rematch' ? `Done in ${seconds < 100 ? `${seconds} seconds` : `${Math.round(seconds / 60)} minutes`}` : after > before ? 'That week is yours' : left ? 'Good practice' : right ? 'Still got it' : "It slipped, and that's useful to know"
  return (
    <div className="relative mx-auto w-full max-w-4xl flex-1 py-4 sm:py-8">
      {(mode !== 'rematch' || after > before) && <Confetti />}
      <div className="text-center"><Bunk mood={mode === 'rematch' && !right ? 'win' : 'caught'} arms={false} className="mx-auto h-28" />
        <h1 ref={heading} tabIndex={-1} className="mt-3 text-4xl font-extrabold outline-none sm:text-5xl">{title}</h1>
        <p className="mx-auto mt-2 max-w-lg text-lg text-sky">{mode === 'rematch' ? (left ? 'You left the tab, so this one was practice. The rematch that counts comes back in a week.' : right ? `You remembered ${topic.title.toLowerCase()} weeks later, with the files closed.` : 'No penalty. Your note is one tap away, and Bunk will ask again in a week.') : `Bunk says he'll "do the reading next time".`}</p></div>

      <div className={`mt-7 grid gap-4 ${note ? 'md:grid-cols-[1.15fr_1fr]' : ''}`}>
        {note && (
          <motion.div initial={{ opacity: 0, y: -40, rotate: -5 }} animate={{ opacity: 1, y: 0, rotate: -1.2 }} transition={{ type: 'spring', stiffness: 150, damping: 15, delay: 0.15 }} className="torn ruled flex flex-col rounded-b-card pt-8 pr-5 pb-5 pl-16 text-navy">
            <p className="font-semibold text-soft">New in your notes: {topic.title}</p>
            <p className="mt-3 font-hand text-2xl leading-[34px] text-cobalt">{completeLine(topic.cloze, note.line)}</p>
            <Link to={`/notes/${note.id}`} className="mt-auto flex min-h-11 items-center gap-1 pt-3 font-semibold text-cobalt hover:underline">Open the note <ArrowRight size={18} /></Link></motion.div>
        )}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="rounded-card border border-white/15 bg-white/8 p-5">
          <div className="flex items-baseline justify-between gap-3"><h2 className="text-xl font-bold">Weeks Kept</h2><p className="font-display text-3xl font-extrabold tabular-nums">{after > before && <span className="text-sky">{before} → </span>}<span className={after > before ? 'text-amber' : ''}>{after}</span><span className="text-lg text-sky"> / 16</span></p></div>
          <div className="mt-3"><Seats rows weeks={now} night pop={popped} /></div>
          <p className="mt-3 text-[15px] text-sky">{mode === 'rematch' ? (after > before ? `Week ${popped.join(', ')} now counts: most of what you caught that week is still right after ${MIN_GAP_DAYS}+ days.` : 'Nothing added this time.') : mode === 'practice' ? "Practice doesn't change this." : <>No change today, on purpose. Bunk comes back around <b className="text-white">{back}</b> with a new question. Get that right and the week counts.</>}</p>
        </motion.section>
      </div>

      {mode !== 'practice' && <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-card bg-white/15 text-center sm:grid-cols-4">{[
        ['Chai points', `${s.chai}`, s.chai - chaiBefore], ['Challenges', played.length, mode === 'challenge' ? 1 : 0], ['Right first time', played.filter((a) => a.correct).length, mode === 'challenge' && right ? 1 : 0], ['Notes', s.notes.length, note && Date.now() - +new Date(note.createdAt) < 600_000 ? 1 : 0],
      ].map(([l, n, d]) => <div key={l} className="bg-ink/85 px-3 py-3.5"><dt className="text-[15px] text-sky">{l}</dt><dd className="font-display text-2xl font-bold tabular-nums">{n}{d ? <span className="ml-1.5 text-base text-amber">{+d > 0 ? `+${d}` : `−${-d}`}</span> : null}</dd></div>)}</dl>}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {go && <Link to={go.to} onClick={play.tap} className={btn('amber', 'lg')}>{go.l} <ArrowRight size={20} /></Link>}
        {mode === 'rematch' && s.notes.some((n) => n.topicId === topic.id) && <Link to={`/notes/${s.notes.find((n) => n.topicId === topic.id)!.id}`} className={btn('night', 'lg')}>Read my note</Link>}
        <Link to={mode === 'rematch' ? '/weeks' : '/'} onClick={play.tap} className={btn('night', 'lg')}>{mode === 'rematch' ? 'See Weeks Kept' : 'Back to dashboard'}</Link></div>
    </div>
  )
}

export function ReportModal({ topic, onClose }: { topic: Topic; onClose: () => void }) {
  const s = useStore()
  const [why, setWhy] = useState('')
  const done = s.reports[topic.id]
  const n = reportCount(topic, s)
  const own = topic.origin !== 'curated'
  return (
    <Modal title={done ? 'Thanks, reported' : "What's off about it?"} onClose={onClose}>
      {done ? (
        <div className="space-y-4"><p>{isPulled(topic, s) ? own ? "It won't be shown to you again." : `That makes ${n} reports, so this claim is pulled from class until someone reviews it.` : `${plural(n, 'report')} so far. At ${PULL_AT}, the claim is pulled from class until it's reviewed.`}</p>{!own && <p className="text-[15px] text-soft">In this demo the other classmates' reports are samples, and there's no reviewer on the other end.</p>}<Button onClick={onClose}>Carry on</Button></div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); if (why) { s.report(topic.id, why); play.notify() } }}>
          <fieldset className="space-y-2"><legend className="sr-only">Reason</legend>{["The slide doesn't say that", 'The explanation is wrong', 'The question is confusing', "It's rude or unfair"].map((r) => (
            <label key={r} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-ctl border-[1.5px] px-4 ${why === r ? 'border-cobalt bg-mist' : 'border-line hover:bg-paper'}`}><input type="radio" name="why" className="size-5 accent-cobalt" checked={why === r} onChange={() => setWhy(r)} />{r}</label>))}</fieldset>
          <p className="mt-4 text-[15px] text-soft">{own ? 'This came from your own file, so one report removes it.' : `Three reports pull a claim for the whole class. This has ${n}.`}</p>
          <button type="submit" disabled={!why} className={btn('cobalt', 'md', 'mt-4')}>Send report</button></form>
      )}
    </Modal>
  )
}
