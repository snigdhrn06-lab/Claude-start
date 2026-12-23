import type { Topic } from '../content/types.ts'
import { quoteOnPage } from '../../shared/ground.js'

/**
 * The no-AI fallback. It takes a real sentence from the PDF, flips one word that decides its
 * meaning, and cites the original. The bluff is false against the source by construction.
 * It cannot simplify or explain, so the UI says "no AI" wherever these cards appear.
 */
const PAIRS: [string, string][] = [
  ['increases', 'decreases'], ['increase', 'decrease'], ['rises', 'falls'], ['higher', 'lower'], ['greater', 'smaller'],
  ['more', 'less'], ['maximum', 'minimum'], ['positive', 'negative'], ['directly', 'inversely'], ['before', 'after'],
  ['fixed', 'variable'], ['short-term', 'long-term'], ['internal', 'external'], ['debited', 'credited'], ['debit', 'credit'],
  ['assets', 'liabilities'], ['asset', 'liability'], ['elastic', 'inelastic'], ['centralised', 'decentralised'], ['formal', 'informal'],
  ['always', 'never'], ['largest', 'smallest'], ['highest', 'lowest'], ['majority', 'minority'], ['advantage', 'disadvantage'],
  ['independent', 'dependent'], ['primary', 'secondary'], ['qualitative', 'quantitative'], ['reduces', 'raises'], ['strengthens', 'weakens'],
]
const FLIP = new Map<string, string>()
for (const [a, b] of PAIRS) { FLIP.set(a, b); if (!FLIP.has(b)) FLIP.set(b, a) }

const VAGUE = /^(this|that|these|those|it|they|he|she|we|you|i|here|there|such|however|but|and|or|so|then|also|thus|hence|therefore|for example|figure|table|chapter|source|page)\b/i

export function sentences(page: string): string[] {
  // Join lines that were only wrapped, keep real breaks.
  const lines = page.split('\n').map((l) => l.replace(/^[\s•●▪◦·*–-]+/, '').trim()).filter(Boolean)
  const joined: string[] = []
  for (const l of lines) {
    const prev = joined[joined.length - 1]
    if (prev && !/[.!?:]$/.test(prev) && /^[a-z(0-9]/.test(l)) joined[joined.length - 1] = `${prev} ${l}`
    else joined.push(l)
  }
  return joined.flatMap((l) => l.split(/(?<=[.!?])\s+(?=[A-Z"“(])/)).map((s) => s.trim())
}

export function flipOnce(sentence: string) {
  const words = [...sentence.matchAll(/[A-Za-z]+(?:-[A-Za-z]+)*/g)]
  const hits = words.filter((m) => FLIP.has(m[0].toLowerCase()))
  if (hits.length !== 1) return null // two flippable words make the meaning ambiguous
  const m = hits[0]
  const word = m[0], to = FLIP.get(word.toLowerCase())!
  // "more than one", "no more", "not always": flipping these does not reliably give a false claim
  const around = sentence.slice(Math.max(0, m.index - 12), m.index + word.length + 6).toLowerCase()
  if (/\b(not|no|never|may|might|can|could|or|sometimes|once|either|whether)\b/.test(around) || /more than|less than|more or less/.test(around)) return null
  const cased = word[0] === word[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to
  const before = sentence.slice(0, m.index), after = sentence.slice(m.index + word.length)
  return { word, to: cased, before, after, flipped: before + cased + after }
}

/** Grows the struck-out part word by word until it can only mean the flipped spot. */
function strikeFrom(claim: string, at: number, word: string) {
  let end = at + word.length
  while (claim.indexOf(claim.slice(at, end)) !== at && end < claim.length) end = (claim.indexOf(' ', end + 1) + 1 || claim.length + 1) - 1
  return claim.slice(at, end)
}

export function rulesTopics(pages: string[], ctx: { courseId: string; fileId: string; week: number; from: number }, limit = 5): Topic[] {
  const out: Topic[] = []
  const seen = new Set<string>()
  const whole = pages.join('\n')
  pages.forEach((text, i) => {
    let onPage = 0
    // "Quantity changes by a smaller percentage" means nothing without the slide it sits on.
    const top = text.split('\n')[0]?.trim() ?? ''
    const about = /^[A-Z]/.test(top) && !/[.:;,]$/.test(top) && top.split(/\s+/).length <= 8 ? `${top.replace(/\?$/, '')}: ` : ''
    for (const s of sentences(text)) {
      if (out.length >= limit * 3 || onPage >= 2) break
      const n = s.split(/\s+/).length
      if (n < 7 || n > 32 || !/^[A-Z]/.test(s) || !/\.$/.test(s) || VAGUE.test(s) || /\?|https?:|www\.|©/.test(s)) continue
      const f = flipOnce(s)
      if (!f || !f.before.trim() || seen.has(s) || !quoteOnPage(s, text)) continue
      if (quoteOnPage(f.flipped, whole)) continue // the "lie" is stated as true somewhere else in the file
      seen.add(s)
      onPage++
      const tellTruth = out.length % 3 === 2 // Bunk is right now and then, or "Bluff!" would always win
      const page = ctx.from + i
      const base = { page, quote: s, correct: s, donkey: '' }
      const lie = { ...base, claim: about + f.flipped, truth: 'bluff' as const, strike: strikeFrom(about + f.flipped, (about + f.before).length, f.to) }
      const truth = { ...base, claim: about + s, truth: 'sahi' as const }
      out.push({
        ...(tellTruth ? truth : lie),
        id: `r-${ctx.fileId}-${out.length}`, ...ctx, origin: 'rules',
        title: s.split(/\s+/).slice(0, 5).join(' ').replace(/[,.;:]$/, ''),
        brag: 'I skimmed this one.',
        cloze: { before: f.before.trim(), after: f.after.trim(), answer: f.word, hint: `Page ${page} has the exact word.`, concepts: [[f.word.toLowerCase()]], reject: [f.to.toLowerCase()] },
        rematch: tellTruth ? lie : truth,
      } as Topic)
    }
  })
  // Spread the picks across the document.
  if (out.length <= limit) return out
  const step = out.length / limit
  return Array.from({ length: limit }, (_, k) => out[Math.floor(k * step)])
}
