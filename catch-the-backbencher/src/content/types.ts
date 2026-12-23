export type Verdict = 'sahi' | 'bluff'

export interface Cloze {
  before: string
  after: string
  /** The model answer shown once the student has tried. */
  answer: string
  hint: string
  /** Every group must be hit. Any phrase inside a group counts. A trailing * matches word endings. */
  concepts: string[][]
  /** Phrases that mean the opposite idea. */
  reject?: string[]
}

export type Visual =
  | { kind: 'elasticity' }
  | { kind: 'bars'; title: string; unit?: string; rows: { label: string; value: number; show: string; tone: 'navy' | 'cobalt' | 'amber' }[]; caption: string }
  | { kind: 'dots'; title: string; rows: { label: string; dots: number[]; marks?: { at: number; label: string }[] }[]; min: number; max: number; caption: string }
  | { kind: 'swap'; title: string; from: string; to: string; caption: string }

export interface Question {
  claim: string
  truth: Verdict
  /** Part of the claim that is wrong, struck out on the reveal. */
  strike?: string
  correct: string
  donkey: string
  page: number
  /** Exact words on that page. Tests check this. */
  quote: string
}

export interface Topic extends Question {
  id: string
  courseId: string
  fileId: string
  week: number
  title: string
  brag: string
  cloze: Cloze
  visual?: Visual
  /** The new question asked a month later. */
  rematch: Question
  /** Illustrative class-level total: [called it right, played]. */
  classTotal?: [number, number]
  /** Illustrative reports already filed by classmates. */
  classReports?: number
  origin: 'curated' | 'ai' | 'rules'
}

export interface Slide {
  title: string
  lines: string[]
}

export interface CourseFile {
  id: string
  courseId: string
  name: string
  title: string
  week: number
  pages: number
  addedAt: string
  sizeKb?: number
  demo: boolean
}

export interface Course {
  id: string
  name: string
  short: string
  code: string
  about: string
  hue: 'cobalt' | 'navy' | 'sky' | 'amber'
}
