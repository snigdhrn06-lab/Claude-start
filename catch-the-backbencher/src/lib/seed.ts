import { DEMO_TOPICS } from '../content/topics.ts'
import { completeLine } from './grade.ts'
import { DAY } from './weeks.ts'
import type { Attempt, Note, StoredCheck } from './store.ts'

/**
 * Riya's illustrative history, laid out relative to today so the demo is always in week 10.
 * [topic, day in semester, her guess was right, chai she bet, what she wrote]
 */
const HISTORY: [string, number, boolean, 1 | 2 | 5, string][] = [
  ['eco-demand', 2, true, 2, 'actually pay for it'],
  ['acc-equation', 3, false, 5, 'debt to the bank'],
  ['biz-planning', 9, true, 1, 'only reduce'],
  ['st-mean', 10, false, 2, 'average'],
  ['acc-debit', 15, false, 5, 'debit'],
  ['eco-shift', 17, true, 2, 'movement'],
  ['biz-delegation', 22, true, 5, 'responsibility'],
  ['eco-related', 30, false, 2, 'substitutes'],
  ['acc-depreciation', 37, true, 1, 'cash'],
  ['st-correlation', 45, true, 2, 'hidden third thing'],
]

/** [topic, days after she first caught it, still right] */
const CHECKS: [string, number, boolean][] = [
  ['eco-demand', 30, true],
  ['acc-equation', 31, true],
  ['biz-planning', 30, true],
  ['st-mean', 32, true],
  ['eco-shift', 30, true],
  ['acc-debit', 30, false],
  ['biz-delegation', 30, true],
  ['eco-related', 9, true], // too early on purpose: it shows a check that does not count
]

export const DEMO_DAY = 65

export function buildSeed(now: Date) {
  const today = new Date(now)
  today.setHours(17, 10, 0, 0)
  const start = today.getTime() - DEMO_DAY * DAY
  const semesterStart = new Date(start - 10 * 3_600_000).toISOString()
  const on = (d: number, minutes = 0) => new Date(start + d * DAY + minutes * 60_000).toISOString()
  const topic = (id: string) => DEMO_TOPICS.find((t) => t.id === id)!

  const attempts: Attempt[] = HISTORY.map(([id, d, right, bet], i) => {
    const t = topic(id)
    return {
      id: `seed-a${i}`, topicId: id, courseId: t.courseId, week: t.week, title: t.title, mode: 'challenge',
      guess: right ? t.truth : t.truth === 'bluff' ? 'sahi' : 'bluff', correct: right, bet, seconds: 48 + ((i * 7) % 19), at: on(d, i * 3),
    }
  })
  const notes: Note[] = HISTORY.map(([id, d, right, , line], i) => {
    const t = topic(id)
    return {
      id: `seed-n${i}`, topicId: id, courseId: t.courseId, title: t.title, week: t.week, claim: t.claim, truth: t.truth, strike: t.strike,
      correct: t.correct, donkey: t.donkey, page: t.page, quote: t.quote, fileId: t.fileId,
      line: line, before: t.cloze.before, after: t.cloze.after, remark: '', caughtFirstTime: right, createdAt: on(d, i * 3), updatedAt: on(d, i * 3),
    }
  })
  const checks: StoredCheck[] = CHECKS.map(([id, after, correct], i) => {
    const h = HISTORY.find((x) => x[0] === id)!
    return { id: `seed-c${i}`, topicId: id, courseId: topic(id).courseId, title: topic(id).title, learnedAt: attempts.find((a) => a.topicId === id)!.at, at: on(h[1] + after, 60), correct, filesClosed: true }
  })
  // 20 to start, bets won and lost, 2 for every finished line
  const chai = HISTORY.reduce((c, [, , right, bet]) => Math.max(0, c + (right ? bet : -bet)) + 2, 20)
  return { semesterStart, attempts, notes, checks, chai }
}

export { completeLine }
