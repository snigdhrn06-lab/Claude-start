import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Course, CourseFile, Topic, Verdict } from '../content/types.ts'
import { DEMO_COURSES, DEMO_TOPICS } from '../content/topics.ts'
import { DECKS } from '../content/slides.ts'
import { DAY, currentWeek, rematchDue, weekTable, type Check, type Learned } from './weeks.ts'
import { buildSeed } from './seed.ts'
import { clearPdfs, dropPdf } from './files.ts'

export type Mode = 'challenge' | 'rematch' | 'practice'

export interface Attempt {
  id: string; topicId: string; courseId: string; week: number; title: string
  mode: Mode; guess: Verdict; correct: boolean; bet: number; seconds: number; at: string
}
export interface StoredCheck extends Check { courseId: string; title: string }
export interface Note {
  id: string; topicId: string; courseId: string; title: string; week: number
  claim: string; truth: Verdict; strike?: string; correct: string; donkey: string
  page: number; quote: string; fileId: string
  before: string; after: string; line: string; remark: string
  caughtFirstTime: boolean; createdAt: string; updatedAt: string
}
export interface Report { reason: string; at: string }

interface Data {
  demo: boolean
  profile: { name: string; programme: string; semesterStart: string }
  sound: boolean
  introSeen: boolean
  weeksVisited: boolean
  chai: number
  courses: Course[]
  files: CourseFile[]
  customTopics: Topic[]
  attempts: Attempt[]
  checks: StoredCheck[]
  notes: Note[]
  reports: Record<string, Report>
}

interface Actions {
  recordAttempt(t: Topic, a: { mode: Mode; guess: Verdict; correct: boolean; bet: number; seconds: number }): void
  recordCheck(t: Topic, correct: boolean, filesClosed: boolean): void
  saveNote(t: Topic, line: string): string
  editNote(id: string, patch: Partial<Pick<Note, 'line' | 'remark'>>): void
  report(topicId: string, reason: string): void
  addCourse(c: { name: string; code: string; about: string }): string
  addFile(f: CourseFile): void
  removeFile(id: string): void
  addTopics(t: Topic[]): void
  setProfile(p: Partial<Data['profile']>): void
  setSound(on: boolean): void
  dismissIntro(): void
  visitWeeks(): void
  resetDemo(): void
  startEmpty(name: string): void
}

const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36)

function demoData(): Omit<Data, 'sound'> {
  const now = new Date()
  const s = buildSeed(now)
  const start = new Date(s.semesterStart).getTime()
  return {
    demo: true,
    profile: { name: 'Riya Sharma', programme: 'BCom, Semester 1', semesterStart: s.semesterStart },
    introSeen: false,
    weeksVisited: false,
    chai: s.chai,
    courses: DEMO_COURSES,
    files: DECKS.map((d) => ({
      id: d.id, courseId: d.courseId, name: d.name, title: d.title, week: d.week, pages: d.slides.length, demo: true,
      addedAt: new Date(Math.min(now.getTime(), start + ((d.week - 1) * 7 + 1) * DAY)).toISOString(),
    })),
    customTopics: [],
    attempts: s.attempts,
    checks: s.checks,
    notes: s.notes,
    reports: {},
  }
}

const HUES: Course['hue'][] = ['cobalt', 'amber', 'sky', 'navy']

export const useStore = create<Data & Actions>()(
  persist(
    (set, get) => ({
      ...demoData(),
      sound: true,

      recordAttempt: (t, a) =>
        set((s) => ({
          attempts: [...s.attempts, { id: uid(), topicId: t.id, courseId: t.courseId, week: t.origin === 'curated' ? t.week : currentWeek(s.profile.semesterStart, new Date()), title: t.title, at: new Date().toISOString(), ...a }],
          chai: a.mode === 'practice' ? s.chai : Math.max(0, s.chai + (a.correct ? a.bet : -a.bet)),
        })),

      recordCheck: (t, correct, filesClosed) =>
        set((s) => {
          const first = s.attempts.find((x) => x.topicId === t.id && x.mode === 'challenge')
          if (!first) return s
          return { checks: [...s.checks, { id: uid(), topicId: t.id, courseId: t.courseId, title: t.title, learnedAt: first.at, at: new Date().toISOString(), correct, filesClosed }] }
        }),

      saveNote: (t, line) => {
        const s = get()
        const now = new Date().toISOString()
        const old = s.notes.find((n) => n.topicId === t.id)
        if (old) {
          set({ notes: s.notes.map((n) => (n.id === old.id ? { ...n, line, updatedAt: now } : n)) })
          return old.id
        }
        const first = s.attempts.find((x) => x.topicId === t.id && x.mode === 'challenge')
        const note: Note = {
          id: uid(), topicId: t.id, courseId: t.courseId, title: t.title, week: first?.week ?? t.week, claim: t.claim, truth: t.truth, strike: t.strike,
          correct: t.correct, donkey: t.donkey, page: t.page, quote: t.quote, fileId: t.fileId,
          before: t.cloze.before, after: t.cloze.after, line, remark: '', caughtFirstTime: first?.correct ?? false, createdAt: now, updatedAt: now,
        }
        set({ notes: [...s.notes, note], chai: s.chai + 2 })
        return note.id
      },

      editNote: (id, patch) => set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)) })),
      report: (topicId, reason) => set((s) => ({ reports: { ...s.reports, [topicId]: { reason, at: new Date().toISOString() } } })),

      addCourse: ({ name, code, about }) => {
        const id = `c-${uid()}`
        set((s) => ({ courses: [...s.courses, { id, name, short: name.split(' ')[0], code, about, hue: HUES[s.courses.length % HUES.length] }] }))
        return id
      },
      addFile: (f) => set((s) => ({ files: [...s.files, f] })),
      removeFile: (id) => {
        void dropPdf(id)
        // Notes stay: they are the student's own words.
        set((s) => ({ files: s.files.filter((f) => f.id !== id), customTopics: s.customTopics.filter((t) => t.fileId !== id || s.attempts.some((a) => a.topicId === t.id)) }))
      },
      addTopics: (t) => set((s) => ({ customTopics: [...s.customTopics, ...t] })),
      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      setSound: (sound) => set({ sound }),
      dismissIntro: () => set({ introSeen: true }),
      visitWeeks: () => { if (!get().weeksVisited) set({ weeksVisited: true }) },
      resetDemo: () => { void clearPdfs(); set(demoData()) },
      startEmpty: (name) => {
        void clearPdfs()
        const d = new Date(); d.setHours(7, 0, 0, 0)
        set({ demo: false, profile: { name, programme: '', semesterStart: d.toISOString() }, introSeen: false, weeksVisited: false, chai: 20, courses: [], files: [], customTopics: [], attempts: [], checks: [], notes: [], reports: {} })
      },
    }),
    { name: 'catch-the-backbencher', version: 1 },
  ),
)

// ---------- read helpers

type S = Pick<Data, 'demo' | 'customTopics' | 'attempts' | 'reports' | 'checks' | 'profile'>

export const allTopics = (s: Pick<S, 'demo' | 'customTopics'>): Topic[] => (s.demo ? [...DEMO_TOPICS, ...s.customTopics] : s.customTopics)

export const reportCount = (t: Topic, s: Pick<S, 'reports'>) => (t.classReports ?? 0) + (s.reports[t.id] ? 1 : 0)
/** Three class reports pull a bluff. Your own uploads have a class of one, so one report is enough. */
export const PULL_AT = 3
export const isPulled = (t: Topic, s: Pick<S, 'reports'>) => reportCount(t, s) >= (t.origin === 'curated' ? PULL_AT : 1)

export const learnedOf = (s: Pick<S, 'attempts'>): Learned[] =>
  s.attempts.filter((a) => a.mode === 'challenge').map((a) => ({ topicId: a.topicId, courseId: a.courseId, week: a.week, at: a.at }))

export const freshTopics = (s: S) => {
  const done = new Set(s.attempts.filter((a) => a.mode === 'challenge').map((a) => a.topicId))
  const list = allTopics(s).filter((t) => !done.has(t.id) && !isPulled(t, s))
  const rank = (t: Topic) => (t.origin !== 'curated' ? 0 : t.id === 'eco-elasticity' ? 1 : 100 - t.week)
  return list.sort((a, b) => rank(a) - rank(b))
}

export const rematches = (s: S, now = new Date()) => {
  const topics = allTopics(s)
  return learnedOf(s)
    .map((l) => ({ topic: topics.find((t) => t.id === l.topicId), learned: l, due: rematchDue(l, s.checks) }))
    .filter((r): r is { topic: Topic; learned: Learned; due: string } => !!r.topic && !!r.due && !isPulled(r.topic, s))
    .map((r) => ({ ...r, isDue: new Date(r.due) <= now }))
    .sort((a, b) => a.due.localeCompare(b.due))
}

export const weeksOf = (s: S, now = new Date()) => weekTable(learnedOf(s), s.checks, s.profile.semesterStart, now)
