import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { AiError, aiReady, generate, MODEL } from './ai.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1) // Render puts one proxy in front

app.use((_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'Content-Security-Policy':
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
  })
  next()
})

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.get('/api/status', (_req, res) => res.json({ ai: aiReady(), model: aiReady() ? MODEL : null }))

// The key is yours and the page is public, so the endpoint is capped twice.
const perVisitor = rateLimit({
  windowMs: 60 * 60 * 1000, limit: Number(process.env.AI_HOURLY_PER_VISITOR) || 8, standardHeaders: true, legacyHeaders: false,
  message: { error: 'You have hit the hourly limit for AI bluffs. Try again later, or use the no-AI option.' },
})
const DAILY = Number(process.env.AI_DAILY_LIMIT) || 100
let day = '', used = 0

app.post('/api/generate', (_req, res, next) => (aiReady() ? next() : res.status(503).json({ error: 'No AI key is set on this server.' })), perVisitor, express.json({ limit: '400kb' }), async (req, res) => {
  const today = new Date().toISOString().slice(0, 10)
  if (today !== day) { day = today; used = 0 }
  if (used >= DAILY) return res.status(429).json({ error: "Today's AI allowance is used up. The no-AI option still works." })
  used++
  try {
    res.json(await generate(req.body))
  } catch (e) {
    if (e instanceof AiError) return res.status(e.status).json({ error: e.message })
    console.error('generate failed:', e)
    res.status(500).json({ error: 'Something broke while writing the bluffs. Please try again.' })
  }
})
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }))

app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }))
app.use(express.static(dist, { maxAge: '1h', setHeaders: (res, file) => { if (file.endsWith('.html')) res.set('Cache-Control', 'no-cache') } }))
app.get(/^\/(?!assets\/|demo\/).*/, (_req, res) => res.set('Cache-Control', 'no-cache').sendFile(path.join(dist, 'index.html')))

app.use((err, _req, res, _next) => {
  const status = err.status || 500
  if (status >= 500) console.error(err)
  res.status(status).json({ error: status === 413 ? 'That is too much text for one go. Pick a smaller page range.' : 'Bad request.' })
})

const port = Number(process.env.PORT) || 8787
app.listen(port, '0.0.0.0', () => console.log(`Bunk is in class on http://localhost:${port} (AI ${aiReady() ? `on, ${MODEL}` : 'off, no key'})`))
