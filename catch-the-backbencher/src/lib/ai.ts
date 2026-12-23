import type { Question, Topic } from '../content/types.ts'

export interface AiStatus { ai: boolean; model: string | null }

let cached: Promise<AiStatus> | undefined
export const aiStatus = () =>
  (cached ??= fetch('/api/status')
    .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : { ai: false, model: null }))
    .catch(() => { cached = undefined; return { ai: false, model: null } }))

interface RawQ { claim: string; truth: 'bluff' | 'sahi'; wrong_part: string; correct: string; simple: string; page: number; quote: string }
interface RawTopic extends RawQ {
  title: string; line_before: string; line_after: string; line_answer: string; line_hint: string; accepted: string[]; opposite: string[]; rematch: RawQ
}

const question = (q: RawQ): Question => ({
  claim: q.claim, truth: q.truth, strike: q.truth === 'bluff' && q.wrong_part && q.claim.includes(q.wrong_part) ? q.wrong_part : undefined,
  correct: q.correct, donkey: q.simple, page: q.page, quote: q.quote,
})

export const MAX_PAGES = 40
export const MAX_CHARS = 150_000

export async function aiTopics(title: string, pages: { page: number; text: string }[], ctx: { courseId: string; fileId: string; week: number }) {
  let res: Response
  try {
    res = await fetch('/api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title, pages }) })
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.")
  }
  const body = await res.json().catch(() => null)
  if (!res.ok || !body) throw new Error(body?.error ?? 'The server gave an unexpected reply. Please try again.')
  const topics: Topic[] = (body.topics as RawTopic[]).map((t, i) => ({
    ...question(t), ...ctx, id: `ai-${ctx.fileId}-${Date.now().toString(36)}-${i}`, origin: 'ai', title: t.title, brag: 'I basically wrote this chapter.',
    cloze: { before: t.line_before, after: t.line_after, answer: t.line_answer, hint: t.line_hint, concepts: [[t.line_answer.toLowerCase(), ...t.accepted.map((a) => a.toLowerCase())]], reject: t.opposite.map((o) => o.toLowerCase()) },
    rematch: question(t.rematch),
  }))
  return { topics, offered: body.offered as number, dropped: body.dropped as number }
}
