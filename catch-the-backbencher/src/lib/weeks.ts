/** The one metric that matters: Weeks Kept, 0 to 16. */
export const DAY = 86_400_000
export const TOTAL_WEEKS = 16
/** A recall check counts only this many days after the material was first caught. */
export const MIN_GAP_DAYS = 21
/** Bunk asks for the rematch around here. */
export const REMATCH_DAYS = 30
export const RETRY_DAYS = 7
export const GOAL_WEEKS = 8

export interface Learned { topicId: string; courseId: string; week: number; at: string }
export interface Check { id: string; topicId: string; at: string; learnedAt: string; correct: boolean; filesClosed: boolean }

export type WeekState = 'kept' | 'slipped' | 'due' | 'waiting' | 'empty' | 'future'

export interface WeekInfo {
  week: number
  state: WeekState
  learned: Learned[]
  right: number
  checked: number
}

const ms = (iso: string) => new Date(iso).getTime()
export const daysBetween = (a: string, b: string) => Math.floor((ms(b) - ms(a)) / DAY)

/** Why a check does or does not count. */
export function checkVerdict(c: Check): 'counts' | 'early' | 'open-files' {
  if (!c.filesClosed) return 'open-files'
  if (daysBetween(c.learnedAt, c.at) < MIN_GAP_DAYS) return 'early'
  return 'counts'
}

export function latestCounted(topicId: string, checks: Check[]): Check | undefined {
  return checks
    .filter((c) => c.topicId === topicId && checkVerdict(c) === 'counts')
    .sort((a, b) => ms(b.at) - ms(a.at))[0]
}

/** When Bunk wants the next rematch. null once the student has shown they still know it. */
export function rematchDue(l: Learned, checks: Check[]): string | null {
  if (latestCounted(l.topicId, checks)?.correct) return null
  // Any attempt that did not earn the week waits 7 days, so nobody can peek and retry on the spot.
  const lastTry = Math.max(0, ...checks.filter((c) => c.topicId === l.topicId).map((c) => ms(c.at)))
  return new Date(Math.max(ms(l.at) + REMATCH_DAYS * DAY, lastTry + RETRY_DAYS * DAY)).toISOString()
}

export function currentWeek(semesterStart: string, now: Date) {
  const w = Math.floor((now.getTime() - ms(semesterStart)) / (7 * DAY)) + 1
  return Math.min(TOTAL_WEEKS, Math.max(1, w))
}

/**
 * A week is kept when most of its checked topics were answered correctly on their latest
 * check, where that check came 21+ days after the first catch with the files closed.
 * Opening the app, playing a bluff or finishing a note never changes this.
 */
export function weekTable(learned: Learned[], checks: Check[], semesterStart: string, now: Date): WeekInfo[] {
  const cur = currentWeek(semesterStart, now)
  return Array.from({ length: TOTAL_WEEKS }, (_, i) => {
    const week = i + 1
    const mine = learned.filter((l) => l.week === week)
    const latest = mine.map((l) => latestCounted(l.topicId, checks)).filter((c): c is Check => !!c)
    const right = latest.filter((c) => c.correct).length
    const base = { week, learned: mine, right, checked: latest.length }
    if (!mine.length) return { ...base, state: week > cur ? 'future' : 'empty' }
    if (latest.length && right * 2 > latest.length) return { ...base, state: 'kept' }
    const isDue = mine.some((l) => { const d = rematchDue(l, checks); return d !== null && ms(d) <= now.getTime() })
    if (isDue) return { ...base, state: 'due' }
    return { ...base, state: latest.length ? 'slipped' : 'waiting' }
  })
}

export const weeksKept = (t: WeekInfo[]) => t.filter((w) => w.state === 'kept').length
