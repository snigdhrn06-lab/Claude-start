import { describe, expect, it } from 'vitest'
import { quoteOnPage } from '../shared/ground.js'
import { DEMO_TOPICS } from '../src/content/topics.ts'
import { completeLine, grade } from '../src/lib/grade.ts'
import { flipOnce, rulesTopics } from '../src/lib/rules.ts'
import { buildSeed } from '../src/lib/seed.ts'
import { DAY, currentWeek, rematchDue, weekTable, weeksKept, type Check, type Learned } from '../src/lib/weeks.ts'

const cloze = (id: string) => DEMO_TOPICS.find((t) => t.id === id)!.cloze

describe('missing-line grading', () => {
  const cases: [string, string, string][] = [
    ['eco-elasticity', 'demand is elastic', 'match'], ['eco-elasticity', 'Demand is elastc!', 'match'], ['eco-elasticity', 'PED > 1', 'match'],
    ['eco-elasticity', 'a lot more people buy it', 'match'], ['eco-elasticity', 'customers are price-sensitive', 'match'], ['eco-elasticity', 'quantity rises by more than price falls', 'match'],
    ['eco-elasticity', 'demand is inelastic', 'miss'], ['eco-elasticity', 'demand is not elastic', 'close'], ['eco-elasticity', 'demand is not inelastic', 'close'], ['eco-elasticity', 'the shop is nice', 'miss'], ['eco-elasticity', '  ', 'empty'],
    ['acc-debit', 'credit', 'miss'], ['acc-debit', 'debit', 'match'], ['acc-equation', 'liablities', 'match'], ['acc-equation', 'debt', 'match'],
    ['st-sample', 'non-random', 'match'], ['st-sample', 'unbiased', 'miss'], ['st-sample', 'random', 'miss'], ['st-sample', 'biassed', 'match'],
    ['eco-shift', 'shift', 'miss'], ['eco-shift', 'movment', 'match'], ['biz-planning', 'increase', 'miss'], ['biz-planning', 'reduce', 'match'],
    ['biz-delegation', 'authority', 'miss'], ['biz-delegation', 'responsibility', 'match'], ['acc-profit', 'comes months later', 'match'], ['acc-profit', "hasn't come yet", 'match'],
    ['biz-herzberg', 'motivate', 'match'], ['biz-herzberg', 'demotivate', 'miss'], ['biz-span', 'taller', 'miss'], ['biz-span', 'flatter', 'match'], ['st-mean', 'median', 'miss'], ['acc-trial', 'match', 'match'],
  ]
  it.each(cases)('%s: "%s" is %s', (id, a, want) => expect(grade(a, cloze(id))).toBe(want))
  it('builds the finished sentence', () => expect(completeLine(cloze('eco-elasticity'), 'demand is elastic. ')).toBe('A price cut helps only if demand is elastic.'))
})

describe('Weeks Kept', () => {
  const t0 = new Date('2026-07-01T10:00:00Z').getTime()
  const iso = (d: number) => new Date(t0 + d * DAY).toISOString()
  const L = (topicId: string, week: number, day: number): Learned => ({ topicId, courseId: 'x', week, at: iso(day) })
  const C = (topicId: string, learned: number, day: number, correct = true, filesClosed = true): Check => ({ id: `${topicId}${day}`, topicId, learnedAt: iso(learned), at: iso(day), correct, filesClosed })
  const kept = (l: Learned[], c: Check[], day = 60) => weeksKept(weekTable(l, c, iso(0), new Date(iso(day))))

  it('activity alone never counts', () => expect(kept([L('a', 1, 1), L('b', 2, 8), L('c', 3, 15)], [])).toBe(0))
  it('20 days is too early, 21 counts', () => { expect(kept([L('a', 1, 1)], [C('a', 1, 21)])).toBe(0); expect(kept([L('a', 1, 1)], [C('a', 1, 22)])).toBe(1) })
  it('open files do not count', () => expect(kept([L('a', 1, 1)], [C('a', 1, 31, true, false)])).toBe(0))
  it('a wrong recall does not count, and a later right one does', () => { expect(kept([L('a', 1, 1)], [C('a', 1, 31, false)])).toBe(0); expect(kept([L('a', 1, 1)], [C('a', 1, 31, false), C('a', 1, 38)])).toBe(1) })
  it('forgetting later removes the week', () => expect(kept([L('a', 1, 1)], [C('a', 1, 31), C('a', 1, 50, false)])).toBe(0))
  it('needs more than half right', () => expect(kept([L('a', 1, 1), L('b', 1, 2)], [C('a', 1, 31), C('b', 2, 32, false)])).toBe(0))
  it('always has 16 weeks and clamps the current one', () => { expect(weekTable([], [], iso(0), new Date(iso(400)))).toHaveLength(16); expect(currentWeek(iso(0), new Date(iso(400)))).toBe(16); expect(currentWeek(iso(0), new Date(iso(-5)))).toBe(1) })
  it('schedules day 30, then a 7-day retry, then stops', () => {
    const l = L('a', 1, 1)
    expect(rematchDue(l, [])).toBe(iso(31)); expect(rematchDue(l, [C('a', 1, 31, false)])).toBe(iso(38)); expect(rematchDue(l, [C('a', 1, 31)])).toBeNull()
    expect(rematchDue(l, [C('a', 1, 31, true, false)])).toBe(iso(38)); expect(rematchDue(l, [C('a', 1, 10)])).toBe(iso(31))
  })
  it('the demo starts at 3 of 16 in week 10 with two rematches due, at any hour', () => {
    for (const h of ['00:05', '09:00', '17:11', '23:55']) {
      const now = new Date(`2026-12-23T${h}:00`)
      const s = buildSeed(now)
      const learned = s.attempts.map((a) => ({ topicId: a.topicId, courseId: a.courseId, week: a.week, at: a.at }))
      expect(weeksKept(weekTable(learned, s.checks, s.semesterStart, now))).toBe(3)
      expect(currentWeek(s.semesterStart, now)).toBe(10)
      expect(learned.filter((l) => { const d = rematchDue(l, s.checks); return d && new Date(d) <= now })).toHaveLength(2)
    }
  })
})

describe('no-AI bluffs from a PDF', () => {
  const pages = ['Unit 3\n• When interest rates rise, the cost of borrowing increases for most firms.\nThis increases risk.\n', 'Fixed costs stay the same when output changes in the\nshort run of production.\nA monopoly has the maximum control over the price it charges.']
  const topics = rulesTopics(pages, { courseId: 'c', fileId: 'f', week: 1, from: 5 })
  it('cites the right page with the exact words', () => {
    expect(topics.length).toBeGreaterThan(1)
    for (const t of topics) for (const q of [t, t.rematch]) { expect(quoteOnPage(q.quote, pages[q.page - 5])).toBe(true); expect(q.claim.endsWith(q.quote)).toBe(q.truth === 'sahi') }
  })
  it('skips vague or ambiguous sentences', () => { expect(flipOnce('Costs rise by more than one percent before tax.')).toBeNull(); expect(topics.some((t) => t.quote.startsWith('This'))).toBe(false) })
  it('names the slide and never bluffs with a line that is true elsewhere', () => {
    const ctx = { courseId: 'c', fileId: 'f', week: 1, from: 1 }
    const [t] = rulesTopics(['Inelastic demand\nHere demand is called inelastic by most textbook writers today.'.replace('Here demand', 'Such a good')], ctx)
    expect(t).toBeUndefined()
    const [u] = rulesTopics(['Elastic goods\nLuxury goods usually have elastic demand in most markets.'], ctx)
    expect(u.claim).toBe('Elastic goods: Luxury goods usually have inelastic demand in most markets.'); expect(u.claim.slice(u.claim.indexOf(u.strike!))).toMatch(/^inelastic demand/)
    expect(rulesTopics(['A\nQuantity then changes by a bigger share, not smaller.', 'Inelastic\nThe quantity sold changes by a smaller percentage than price.', 'Elastic\nThe quantity sold changes by a greater percentage than price.'], ctx)).toEqual([])
  })
  it('returns nothing rather than guessing', () => expect(rulesTopics(['Just a heading', 'Contact: sir@college.in'], { courseId: 'c', fileId: 'f', week: 1, from: 1 })).toEqual([]))
  it('rejects a made-up quote', () => expect(quoteOnPage('Interest rates always fall in winter.', pages[0])).toBe(false))
})
