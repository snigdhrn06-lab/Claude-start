// Prints the sample slides in src/content/slides.ts to real PDFs in public/demo.
// Needs Playwright with Chromium on the machine. The PDFs are committed, so deploys never run this.
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { execSync } from 'node:child_process'
import path from 'node:path'
import { DECKS } from '../src/content/slides.ts'

const require = createRequire(import.meta.url)
let pw
try { pw = require('playwright') } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')) }
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const out = new URL('../public/demo/', import.meta.url).pathname
mkdirSync(out, { recursive: true })

const browser = await pw.chromium.launch()
const page = await browser.newPage()
for (const d of DECKS) {
  await page.setContent(`<html lang="en"><title>${esc(d.title)}</title><style>
    @page { size: 960px 540px; margin: 0 } * { box-sizing: border-box; margin: 0; font-variant-ligatures: none }
    section { width: 960px; height: 540px; padding: 56px 72px; position: relative; break-after: page; font-family: 'Liberation Sans', Arial, sans-serif; color: #0a1a55; background: #fff; border-top: 14px solid #1b45c8 }
    section:last-child { break-after: auto }
    h1 { font-size: 38px; margin-bottom: 34px } p { font-size: 25px; line-height: 1.45; margin-bottom: 20px; padding-left: 22px; border-left: 5px solid #ffb51f }
    footer { position: absolute; left: 72px; right: 72px; bottom: 26px; font-size: 14px; color: #5a678f; display: flex; justify-content: space-between }
  </style>${d.slides.map((s, i) => `<section><h1>${esc(s.title)}</h1>${s.lines.map((l) => `<p>${esc(l)}</p>`).join('')}<footer><span>${esc(d.title)}. Sample slides written for the Catch the Backbencher demo.</span><span>Slide ${i + 1}</span></footer></section>`).join('')}`)
  await page.pdf({ path: `${out}${d.name}`, preferCSSPageSize: true, printBackground: true })
  console.log(d.name, d.slides.length, 'slides')
}
await browser.close()
