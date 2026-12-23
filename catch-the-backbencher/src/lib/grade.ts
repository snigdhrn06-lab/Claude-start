import type { Cloze } from '../content/types.ts'
import { normalise } from '../../shared/ground.js'

export type Grade = 'match' | 'close' | 'miss' | 'empty'

const NEG = new Set(['not', 'never', 'no', 'without', 'isnt', 'doesnt', 'dont', 'wont', 'cant', 'cannot', 'didnt', 'arent', 'wasnt', 'hasnt', 'havent'])

const tokens = (s: string) =>
  normalise(s)
    .replace(/'/g, '')
    .replace(/([<>=])/g, ' $1 ')
    .replace(/[^\p{L}\p{N}<>=]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)

/** True when a and b differ by at most one edit or one swap of neighbours. */
function oneSlip(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  const ra = a.slice(i), rb = b.slice(i)
  return (
    ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) ||
    (ra.length > 1 && ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2))
  )
}

function wordHit(word: string, pattern: string, fuzzy: boolean) {
  const stem = pattern.endsWith('*')
  const p = stem ? pattern.slice(0, -1) : pattern
  if (stem ? word.startsWith(p) : word === p) return true
  if (!fuzzy || p.length < 5) return false
  if (!stem) return oneSlip(word, p)
  return [p.length - 1, p.length, p.length + 1].some((n) => oneSlip(word.slice(0, n), p))
}

/** Finds a phrase in the answer. Returns whether it appears plainly or only after a "not". */
function find(ans: string[], phrase: string, fuzzy: boolean): 'yes' | 'negated' | null {
  const pat = phrase.split(' ').flatMap((w) => {
    const star = w.endsWith('*')
    const t = tokens(star ? w.slice(0, -1) : w)
    if (star && t.length) t[t.length - 1] += '*'
    return t
  })
  let seen: 'negated' | null = null
  for (let i = 0; i + pat.length <= ans.length; i++) {
    if (!pat.every((p, k) => wordHit(ans[i + k], p, fuzzy))) continue
    const before = ans.slice(Math.max(0, i - 2), i)
    if (!before.some((w) => NEG.has(w))) return 'yes'
    seen = 'negated'
  }
  return seen
}

/**
 * Checks the idea, not the spelling. Each concept group lists several ways to say
 * the same thing; the answer must hit every group and must not say the opposite.
 */
export function grade(answer: string, cloze: Cloze): Grade {
  const ans = tokens(answer)
  if (!ans.length) return 'empty'
  const rejects = (cloze.reject ?? []).map((r) => find(ans, r, false))
  // "wrong word" wins unless the student negated it ("not inelastic")
  let backwards = false
  const concepts = cloze.concepts.map((group) => {
    const hits = group.map((g) => ({ g, hit: find(ans, g, true) }))
    if (hits.some((h) => h.hit === 'negated')) backwards = true
    return hits.filter((h) => h.hit === 'yes').map((h) => h.g)
  })
  const allHit = concepts.every((c) => c.length > 0)
  const opposed = (cloze.reject ?? []).some((r, i) => {
    if (rejects[i] !== 'yes') return false
    // a reject word inside an accepted phrase ("not random", "non random") is fine
    return !concepts.flat().some((c) => tokens(c.replace('*', '')).join(' ').includes(tokens(r.replace('*', '')).join(' ')) && c !== r)
  })
  if (opposed) return 'miss'
  if (allHit) return 'match'
  if (backwards || concepts.some((c) => c.length) || rejects.includes('negated')) return 'close'
  return 'miss'
}

export const completeLine = (c: Cloze, answer: string) => {
  const a = answer.trim().replace(/[.\s]+$/, '')
  const gap = /^[.,;:]/.test(c.after) ? '' : ' '
  return `${c.before} ${a}${c.after ? gap + c.after : ''}`.trim()
}
