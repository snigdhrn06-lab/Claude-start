import { readFileSync } from 'node:fs'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { beforeAll, describe, expect, it } from 'vitest'
import { quoteOnPage } from '../shared/ground.js'
import { DECKS } from '../src/content/slides.ts'
import { DEMO_TOPICS } from '../src/content/topics.ts'
import { grade } from '../src/lib/grade.ts'

const pdf: Record<string, string[]> = {}
beforeAll(async () => {
  await Promise.all(DECKS.map(async (d) => {
    const doc = await getDocument({ data: new Uint8Array(readFileSync(new URL(`../public/demo/${d.name}`, import.meta.url))) }).promise
    pdf[d.id] = []
    for (let i = 1; i <= doc.numPages; i++) pdf[d.id].push((await (await doc.getPage(i)).getTextContent()).items.map((t) => ('str' in t ? t.str + (t.hasEOL ? '\n' : '') : '')).join(''))
  }))
})

describe('demo citations are real', () => {
  it('every deck prints one PDF page per slide', () => DECKS.forEach((d) => expect(pdf[d.id].length).toBe(d.slides.length)))
  for (const t of DEMO_TOPICS)
    it(t.id, () => {
      for (const q of [t, t.rematch]) {
        expect(quoteOnPage(q.quote, pdf[t.fileId][q.page - 1]), `${t.id} p${q.page}`).toBe(true)
        if (q.truth === 'bluff') expect(q.claim).toContain(q.strike!)
        else expect(q.strike).toBeUndefined()
      }
      expect(t.rematch.claim).not.toBe(t.claim)
      expect(grade(t.cloze.answer, t.cloze)).toBe('match')
    })
})
