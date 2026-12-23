// Clicks through the real app in Chromium. Start the server first (npm run build && npm start).
// Usage: npm run e2e -- [base url]. Needs Playwright on the machine.
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import assert from 'node:assert/strict'
import path from 'node:path'
const require = createRequire(import.meta.url)
let pw
try { pw = require('playwright') } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')) }
const BASE = process.argv[2] || 'http://localhost:8787'
const SHOTS = process.env.SHOTS
const root = path.resolve(new URL('..', import.meta.url).pathname)
const browser = await pw.chromium.launch()
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }

async function scenario(name, opts, fn) {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 850 }, acceptDownloads: true, ...opts })
  const p = await ctx.newPage()
  p.setDefaultTimeout(8000)
  const errors = []
  p.on('console', (m) => ['error'].includes(m.type()) && errors.push(m.text()))
  p.on('pageerror', (e) => errors.push(String(e)))
  const shot = async (n) => { if (SHOTS) { await p.waitForTimeout(1100); await p.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true }) } }
  const wide = async () => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${p.url()} scrolls sideways`)
  const store = () => p.evaluate(() => JSON.parse(localStorage.getItem('catch-the-backbencher')).state)
  try { await fn({ p, ctx, shot, wide, store }); assert.deepEqual(errors, [], 'console errors'); console.log('ok  ', name); return true }
  catch (e) { console.log('FAIL', name, '\n', e.message); if (SHOTS) await p.screenshot({ path: `${SHOTS}/FAIL-${name.replace(/\W+/g, '-')}.png` }); return false }
  finally { await ctx.close() }
}
const btn = (p, name) => p.getByRole('button', { name })
const link = (p, name) => p.getByRole('link', { name })

const journey = (tag) => async ({ p, shot, wide, store }) => {
  await p.goto(BASE)
  await link(p, 'Is he bluffing?').click()
  assert.ok(await btn(p, 'Pick one first').isDisabled())
  await btn(p, /^Bluff!/).click(); await btn(p, '5 chai points').click()
  await btn(p, 'Lock it in').click()
  await p.getByRole('heading', { name: 'Caught him!' }).waitFor()
  await p.getByText('+5 chai').waitFor(); await wide(); await shot(`${tag}-reveal`)
  await p.getByRole('slider').fill('10')
  await p.getByText('₹2,340').waitFor()
  await btn(p, 'Buyers barely react').click(); await p.getByText('₹1,872').waitFor()
  await btn(p, 'Open Slide 14').click()
  await p.getByRole('dialog').getByText('Slide 14 of 15').waitFor()
  await btn(p, 'Close').click()
  await btn(p, 'Now finish the line').click()
  const gap = p.getByLabel('The missing idea')
  await gap.fill('demand is inelastic'); await btn(p, 'Check it').click(); await p.getByText('Not quite it.').waitFor()
  await gap.fill('demand is elastic'); await btn(p, 'Check it').click(); await p.getByText("That's the idea.").waitFor(); await wide(); await shot(`${tag}-line`)
  await btn(p, 'Save to my notes').click()
  await p.getByRole('heading', { name: /^Done in/ }).waitFor(); await wide(); await shot(`${tag}-done`)
  let s = await store()
  assert.equal(s.chai, 39 + 5 + 2); assert.equal(s.attempts.length, 11); assert.equal(s.notes.length, 11); assert.equal(s.checks.length, 8)
  await p.getByText('3 / 16').waitFor()
  await link(p, 'Open the note').click()
  await p.getByText('A price cut helps only if demand is elastic.').first().waitFor()
  await btn(p, 'Edit').click(); await p.getByLabel('Anything to add?').fill('Like the canteen samosas'); await btn(p, 'Save').click()
  await p.getByText('Like the canteen samosas').first().waitFor(); await wide(); await shot(`${tag}-note`)
  await p.reload(); await p.getByText('Like the canteen samosas').first().waitFor()
  // Replays must not farm chai or duplicate notes.
  await p.goto(`${BASE}/play/eco-elasticity`); await p.getByText("just practice").waitFor()
  await btn(p, /^Sahi/).click(); await btn(p, 'Lock it in').click(); await p.getByRole('heading', { name: 'He got that one past you' }).waitFor()
  s = await store(); assert.equal(s.chai, 46); assert.equal(s.notes.length, 11)
}

const results = await Promise.all([
  scenario('main journey, desktop', {}, journey('desktop')),
  scenario('main journey, phone', PHONE, journey('phone')),
  scenario('main journey, reduced motion', { reducedMotion: 'reduce' }, journey('reduced')),

  scenario('wrong guess, keyboard, own answer', {}, async ({ p, store, shot }) => {
    await p.goto(`${BASE}/play/acc-trial`); await btn(p, /^Bluff!/).waitFor()
    await p.keyboard.press('b'); await p.keyboard.press('5'); await p.keyboard.press('Enter')
    await p.getByRole('heading', { name: 'He actually knew this one' }).waitFor(); await p.getByText('−5 chai').waitFor(); await shot('wrong')
    await btn(p, 'Now finish the line').click()
    const gap = p.getByLabel('The missing idea')
    await btn(p, 'Check it').click(); await p.getByText('Put something in the gap').waitFor()
    for (const t of ['bananas', 'mangoes']) { await gap.fill(t); await p.keyboard.press('Enter'); await p.getByText('Not quite it.').waitFor(); await p.waitForTimeout(400) }
    await btn(p, 'I meant the same').click(); await p.getByRole('heading', { name: /^Done in/ }).waitFor()
    assert.equal((await store()).chai, 39 - 5 + 2)
  }),

  scenario('rematches move Weeks Kept', {}, async ({ p, store, shot }) => {
    await p.goto(`${BASE}/play/acc-debit?rematch`); await p.getByText('Files closed.').waitFor()
    await btn(p, /^Bluff!/).click(); await btn(p, 'Lock it in').click(); await btn(p, 'See what it changed').click()
    await p.getByRole('heading', { name: 'That week is yours' }).waitFor(); await p.getByText('3 → 4').waitFor(); await shot('rematch')
    await link(p, 'Next rematch').click(); await btn(p, /^Bluff!/).click(); await btn(p, 'Lock it in').click(); await btn(p, 'See what it changed').click()
    await p.getByRole('heading', { name: /It slipped/ }).waitFor()
    await link(p, 'See Weeks Kept').click(); await p.getByText('4 of 16 kept').waitFor()
    assert.equal((await store()).checks.length, 10)
    // Already played: the same link is now practice.
    await p.goto(`${BASE}/play/acc-debit?rematch`); await p.getByText('just practice').waitFor()
  }),

  scenario('leaving the tab voids a rematch', {}, async ({ p, store }) => {
    await p.goto(`${BASE}/play/acc-debit?rematch`); await p.getByText('Files closed.').waitFor()
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
    await p.getByText('You left this tab').waitFor()
    await btn(p, /^Bluff!/).click(); await btn(p, 'Lock it in').click(); await btn(p, 'See what it changed').click()
    await p.getByRole('heading', { name: 'Good practice' }).waitFor()
    assert.equal((await store()).checks.at(-1).filesClosed, false)
    await p.goto(`${BASE}/weeks`); await p.getByText('3 of 16 kept').waitFor()
  }),

  scenario('third report pulls a claim', {}, async ({ p }) => {
    await p.goto(`${BASE}/play/biz-herzberg`); await btn(p, /^Bluff!/).click(); await btn(p, 'Lock it in').click()
    await btn(p, /Report it/).click(); await p.getByLabel('The question is confusing').check(); await btn(p, 'Send report').click()
    await p.getByText('That makes 3 reports').waitFor()
    await p.goto(`${BASE}/catch`); await p.getByRole('heading', { name: 'Pulled for review' }).waitFor()
    await p.goto(`${BASE}/play/biz-herzberg`); await p.getByText('This claim was pulled').waitFor()
  }),

  scenario('notes: search, filter, sort, export', {}, async ({ p, ctx }) => {
    await p.goto(`${BASE}/notes`)
    const cards = p.locator('main ul > li')
    assert.equal(await cards.count(), 10)
    await p.getByPlaceholder('Search your notes').fill('coffee'); await p.waitForTimeout(100); assert.equal(await cards.count(), 1)
    await p.getByPlaceholder('Search your notes').fill('zzz'); await p.getByText('Nothing matches').waitFor(); await btn(p, 'Clear filters').click()
    await p.getByLabel('Course').selectOption({ label: 'Economics' }); assert.equal(await cards.count(), 3)
    await p.getByLabel('Topic').selectOption('Movement or shift'); assert.equal(await cards.count(), 1)
    await p.getByLabel('Course').selectOption(''); await p.getByLabel('Sort').selectOption('az'); assert.match(await cards.first().innerText(), /Correlation/)
    const [d] = await Promise.all([p.waitForEvent('download'), btn(p, 'Markdown').click()]); assert.equal(d.suggestedFilename(), 'my-notes.md')
    await p.emulateMedia({ media: 'print' }); assert.ok(await p.locator('.print-only').isVisible()); assert.ok(!(await p.locator('aside').isVisible()))
    void ctx
  }),

  scenario('course, upload, no-AI claims, source page', {}, async ({ p, shot, store }) => {
    await p.goto(`${BASE}/courses`); await btn(p, 'Add a course').click()
    await p.getByLabel('Course name').fill('Economics'); await p.getByText('already have a course').waitFor()
    await p.getByLabel('Course name').fill('Micro Lab'); await p.getByRole('dialog').getByRole('button', { name: 'Add course' }).click()
    await p.getByRole('heading', { name: 'Micro Lab' }).waitFor(); await btn(p, 'Upload a PDF').click()
    const input = p.locator('input[type=file]')
    await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') }); await p.getByText("isn't a PDF").waitFor()
    await input.setInputFiles({ name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not really a pdf') }); await p.getByText("won't open as a PDF").waitFor()
    await input.setInputFiles(path.join(root, 'public/demo/ECO_Unit2_Elasticity.pdf'))
    await p.getByRole('heading', { name: 'ECO Unit2 Elasticity' }).waitFor()
    await btn(p, /without AI/i).click(); await p.getByText(/claims? from pages 1 to 15/).waitFor(); await shot('upload')
    const t = (await store()).customTopics; assert.ok(t.length >= 2)
    await p.goto(`${BASE}/play/${t[0].id}`); await btn(p, t[0].truth === 'bluff' ? /^Bluff!/ : /^Sahi/).click(); await btn(p, 'Lock it in').click()
    await btn(p, 'Open the full page').click(); await p.locator('dialog canvas:not(.opacity-0)').waitFor(); await p.locator('dialog span.absolute').first().waitFor(); await shot('source')
    await btn(p, 'Close').click(); await btn(p, 'Now finish the line').click(); await p.getByLabel('The missing idea').fill(t[0].cloze.answer); await btn(p, 'Check it').click(); await btn(p, 'Save to my notes').click(); await p.getByRole('heading', { name: /^Done in/ }).waitFor()
    await p.goto(`${BASE}/files/${t[0].fileId}`); await btn(p, 'Remove').click(); await btn(p, 'Remove it').click(); await p.getByText('Nothing here yet.').waitFor()
    const s = await store(); assert.equal(s.notes.length, 11); assert.equal(s.files.length, 8)
  }),

  scenario('empty account, settings, menus, 404', PHONE, async ({ p, wide, shot, store }) => {
    await p.goto(`${BASE}/settings`); await btn(p, 'Start with my own name').click(); await p.getByLabel('Your name').fill('Aarav'); await btn(p, 'Clear and start').click()
    await p.getByText('Hey Aarav').waitFor(); await wide(); await shot('empty')
    for (const u of ['/courses', '/catch', '/notes', '/weeks']) { await p.goto(BASE + u); await wide() }
    await p.getByText('Nothing to remember yet').waitFor()
    await p.goto(`${BASE}/settings`); await btn(p, "Reset to Riya's demo").click(); await btn(p, /^Reset$/).click(); await p.getByText('Hey Riya').waitFor()
    await btn(p, 'Demo guide').click(); await p.getByText("You're trying this as Riya").waitFor(); await p.keyboard.press('Escape')
    await btn(p, /^Notifications/).click(); await p.getByText('Bunk has been talking').waitFor(); await wide(); await shot('bell'); await p.keyboard.press('Escape')
    await btn(p, 'Turn sound off').click(); assert.equal((await store()).sound, false)
    await p.goto(`${BASE}/nope`); await p.getByText('Bunk swears this page exists').waitFor()
  }),

  scenario('every link on every screen resolves', {}, async ({ p, wide }) => {
    const seen = new Set(['/']), todo = ['/']
    while (todo.length) {
      const u = todo.shift(); await p.goto(BASE + u); await p.waitForTimeout(60); await wide()
      assert.equal(await p.getByText(/swears this page|isn't here|No such course|can't remember/).count(), 0, `dead link ${u}`)
      for (const h of await p.locator('a[href^="/"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')))) { const c = h.split('#')[0]; if (c && !c.startsWith('/demo') && !seen.has(c)) { seen.add(c); todo.push(c) } }
    }
    console.log(`      ${seen.size} links followed`)
  }),
])
await browser.close()
process.exit(results.every(Boolean) ? 0 : 1)
