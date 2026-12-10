// QA and screenshots for The Setu Experience.
// Usage: node scripts/screenshots.mjs [dist] [--quick]
// Walks every chapter and step, saves shots/exp-CC-S.png, then checks resume after reload,
// direct links (#ch=…), the keyboard, and that no request leaves the machine.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const root = resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'dist');
const quick = process.argv.includes('--quick');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  try {
    const p = join(root, decodeURIComponent((req.url || '/').split('?')[0]).replace(/\/$/, '/index.html'));
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(4181);
const base = 'http://localhost:4181/index.html';
const out = resolve('shots');
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errors = [];
const external = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4181') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) external.push(r.url()); });
const state = () => page.evaluate(() => { const s = window.__exp.state(); return { phase: s.phase, chapter: s.chapter, step: s.step, completed: s.completed, playing: s.playing }; });
const check = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) process.exitCode = 1; };

await page.goto(`${base}?mode=experience`);
await page.evaluate(() => localStorage.removeItem('setu.experience.v1'));
await page.reload();
await page.waitForFunction(() => window.__ready && window.__exp, null, { timeout: 120000 });
await page.waitForTimeout(5200);
await page.screenshot({ path: join(out, 'exp-opening.png') });
check((await page.getByRole('button', { name: /resume/i }).isDisabled()), 'Resume is disabled when nothing is saved');

await page.getByRole('button', { name: /begin experience/i }).click();
await page.waitForTimeout(900);
const chapters = await page.evaluate(() => window.__exp.chapters);
for (let c = 0; c < chapters.length; c++) {
  for (let s = 0; s < chapters[c].steps; s++) {
    if (quick && s !== chapters[c].steps - 1) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); continue; }
    await page.waitForTimeout(c === 9 && s === chapters[c].steps - 1 ? 5200 : 1900);
    await page.mouse.move(960, 200);
    await page.waitForTimeout(100);
    await page.screenshot({ path: join(out, `exp-${String(c).padStart(2, '0')}-${s}.png`) });
    const st = await state();
    if (st.chapter !== c || st.step !== s) check(false, `expected ${c}.${s}, got ${st.chapter}.${st.step}`);
    if (!(c === chapters.length - 1 && s === chapters[c].steps - 1)) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(80);
  }
}
let st = await state();
check(st.chapter === 9 && st.completed.length === 10, `walked all 10 chapters (completed ${st.completed.length})`);
check((await page.evaluate(() => location.hash)) === '#ch=9&s=4', 'link follows position');

// back through the keyboard
await page.keyboard.press('ArrowLeft');
st = await state();
check(st.chapter === 9 && st.step === 3, '← goes back one step');
await page.keyboard.press('Shift+ArrowLeft');
st = await state();
check(st.chapter === 9 && st.step === 0, 'Shift+← goes to the chapter start');
await page.keyboard.press('3');
await page.waitForTimeout(700);
st = await state();
check(st.chapter === 3 && st.step === 0, 'digit 3 jumps to chapter 03');
await page.keyboard.press('ArrowRight');
await page.keyboard.press('Space');
st = await state();
check(st.playing === true, 'Space starts play');
await page.keyboard.press('Space');
check((await state()).playing === false, 'Space pauses');
await page.keyboard.press('n');
await page.waitForTimeout(500);
check(await page.getByRole('dialog', { name: 'Chapter navigator' }).isVisible(), 'N opens the navigator');
await page.screenshot({ path: join(out, 'exp-navigator.png') });
await page.getByRole('dialog', { name: 'Chapter navigator' }).getByRole('button', { name: /The Right Fix/ }).click();
await page.waitForTimeout(700);
st = await state();
check(st.chapter === 6, 'navigator click jumps to 06');
await page.keyboard.press('?');
await page.waitForTimeout(400);
check(await page.getByRole('dialog', { name: 'Keyboard shortcuts' }).isVisible(), '? opens the shortcut guide');
await page.screenshot({ path: join(out, 'exp-help.png') });
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
check(!(await page.getByRole('dialog', { name: 'Keyboard shortcuts' }).isVisible().catch(() => false)), 'Esc closes the guide');

// interactions inside chapters
await page.keyboard.press('3');
await page.waitForTimeout(1600);
await page.getByRole('button', { name: /Risk \+ cause model/ }).click();
await page.waitForTimeout(700);
check(await page.getByText('What comes out').isVisible(), '03: selecting a stage opens its detail');
await page.screenshot({ path: join(out, 'exp-03-detail.png') });
await page.keyboard.press('5');
await page.waitForTimeout(1200);
await page.getByRole('button', { name: /inspect the data flow/i }).click();
await page.waitForTimeout(1200);
check((await state()).step === 1, '05: Inspect the data flow advances the chapter');
await page.keyboard.press('1');
await page.waitForTimeout(1000);
await page.getByRole('button', { name: /play sunita's journey/i }).click();
await page.waitForTimeout(5500);
check((await state()).step >= 2, "01: Play Sunita's journey runs the timeline");

// resume after refresh
await page.keyboard.press('7');
await page.waitForTimeout(600);
await page.keyboard.press('ArrowRight');
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(400);
await page.goto(`${base}?mode=experience`);
await page.waitForFunction(() => window.__ready && window.__exp, null, { timeout: 120000 });
await page.waitForTimeout(4800);
const resumeBtn = page.getByRole('button', { name: /resume/i });
check(await resumeBtn.isEnabled(), 'Resume is offered after a refresh');
check(await page.getByRole('button', { name: /start from beginning/i }).isVisible(), 'Start from beginning is offered');
await page.screenshot({ path: join(out, 'exp-opening-resume.png') });
await resumeBtn.click();
await page.waitForTimeout(800);
st = await state();
check(st.chapter === 7 && st.step === 2, `resume returns to 07 step 3 (got ${st.chapter}.${st.step})`);

// direct link
await page.goto(`${base}?mode=experience#ch=4&s=3`);
await page.waitForFunction(() => window.__ready && window.__exp, null, { timeout: 120000 });
await page.waitForTimeout(2500);
st = await state();
check(st.phase === 'show' && st.chapter === 4 && st.step === 3, 'direct link #ch=4&s=3 opens 04 at step 4');
await page.goto(`${base}?mode=judge&ch=8`);
await page.waitForFunction(() => window.__ready && window.__exp, null, { timeout: 120000 });
await page.waitForTimeout(1200);
st = await state();
check(st.chapter === 8, 'old ?mode=judge link with ?ch=8 opens 08');

// Esc returns to the opening
await page.keyboard.press('Escape');
await page.waitForTimeout(800);
check((await state()).phase === 'opening', 'Esc returns to the opening screen');

// other modes still render
for (const m of ['console', 'sandbox', 'evidence']) {
  await page.goto(`${base}?mode=${m}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  const txt = await page.locator('body').innerText();
  check(txt.length > 200, `${m} renders`);
}

check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
check(external.length === 0, `no external requests${external.length ? ': ' + external.slice(0, 3).join(' ') : ''}`);
await browser.close();
server.close();
