import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, expect, it } from 'vitest'

// A stand-in for the Claude API. It checks our request shape and our source checks, not the model.
const page = 'Demand is inelastic when buyers barely react to price. Necessities tend to have inelastic demand.'
const q = (over = {}) => ({ claim: 'Salt demand is very elastic.', truth: 'bluff', wrong_part: 'very elastic', correct: 'It is inelastic.', simple: 'People buy it anyway.', page: 7, quote: 'Necessities tend to have inelastic demand.', ...over })
const topic = (title: string, over = {}, re = {}) => ({ title, ...q(over), line_before: 'Salt demand is', line_after: '.', line_answer: 'inelastic', line_hint: 'React or not?', accepted: ['not elastic'], opposite: ['elastic'], rematch: q({ claim: 'People buy salt anyway.', truth: 'sahi', wrong_part: '', ...re }) })
let server: Server, bodies: Record<string, any>[] = [], stop = 'end_turn'
let ai: { generate(b: unknown): Promise<{ topics: { title: string }[]; offered: number; dropped: number }> }

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = ''
    req.on('data', (d) => (raw += d)).on('end', () => {
      const b = JSON.parse(raw)
      bodies.push(b)
      const out = JSON.stringify(b.output_config.format.schema).includes('verdicts')
        ? { verdicts: ['0a', '0b', '1a', '1b'].map((id) => ({ id, quote_vs_claim: id === '1a' ? 'does_not_settle' : id.endsWith('a') ? 'contradicts' : 'supports', explanation_supported: true })) }
        : { topics: [topic('Good'), topic('Judge says no'), topic('Invented quote', { quote: 'Salt is always elastic in winter months.' }), topic('Wrong page', { page: 8 }), topic('Bad rematch', {}, { quote: 'This is nowhere on the page at all.' })] }
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: b.model, content: [{ type: 'text', text: JSON.stringify(out) }], stop_reason: stop, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }))
    })
  })
  await new Promise<void>((r) => server.listen(0, r))
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  process.env.ANTHROPIC_API_KEY = 'test-key'
  // @ts-expect-error plain JS module
  ai = await import('../server/ai.js')
})
afterAll(() => server.close())
const body = { title: 'Unit 2', pages: [{ page: 7, text: page }, { page: 8, text: 'Something else entirely.' }] }

it('keeps only claims whose quote is on the page and survives the second reader', async () => {
  const r = await ai.generate(body)
  expect(r.topics.map((t) => t.title)).toEqual(['Good'])
  expect(r).toMatchObject({ offered: 5, dropped: 4 })
  expect(bodies).toHaveLength(2)
  expect(JSON.stringify(bodies[1])).not.toContain('Invented quote')
})
it('refuses unfinished replies and bad input', async () => {
  stop = 'max_tokens'
  await expect(ai.generate(body)).rejects.toMatchObject({ status: 502 })
  await expect(ai.generate({ title: 'x', pages: [] })).rejects.toMatchObject({ status: 400 })
})
