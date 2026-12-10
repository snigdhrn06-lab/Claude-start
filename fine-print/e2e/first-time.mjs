// First-time-user test: landing → tutorial → finished, in under 3 minutes and under 10 clicks,
// with no console errors. Usage: node e2e/first-time.mjs [baseUrl]  (start `npm run preview` first)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:4173';
const SHOTS = process.env.SHOTS_DIR ?? 'e2e/shots/ftue';
mkdirSync(SHOTS, { recursive: true });
const errors = [];
let clicks = 0;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: Number(process.env.W ?? 1440), height: Number(process.env.H ?? 900) }, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
const shot = (n) => page.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true });
const click = async (loc) => { clicks++; await loc.click(); };
const t0 = Date.now();
try {
  await page.goto(BASE + '/');
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '/');
  await shot('01-landing');
  await click(page.getByRole('link', { name: /Play free/ }).first());
  await page.getByRole('heading', { name: 'First day' }).waitFor();
  await shot('02-plan');
  // The one control: slide toward accounts (a click on the track counts as one interaction).
  const slider = page.getByRole('slider').first();
  const box = await slider.boundingBox();
  clicks++; await page.mouse.click(box.x + box.width * 0.6, box.y + box.height / 2);
  await click(page.getByRole('button', { name: 'Sign the plan' }));
  await page.getByText('Who will take home the biggest bonus?').waitFor();
  await shot('03-predict');
  await click(page.getByRole('button', { name: 'Vikram' }));
  await click(page.getByRole('button', { name: 'Run the quarter' }));
  await page.getByText(/Week \d+/).waitFor();
  await page.waitForTimeout(1600);
  await shot('04-run');
  await click(page.getByRole('button', { name: 'See the results' }));
  await page.getByText('the reveal').waitFor();
  await page.waitForTimeout(1400);
  await shot('05-reveal');
  await click(page.getByRole('button', { name: /Dig in/ }));
  await page.getByRole('tablist').waitFor();
  await page.waitForTimeout(500);
  await shot('06-dig');
  await click(page.getByRole('button', { name: 'Finish the tutorial' }));
  await page.getByRole('dialog').waitFor();
  await page.waitForTimeout(800);
  await shot('07-done');
  const secs = (Date.now() - t0) / 1000;
  console.log(`clicks=${clicks} seconds=${secs.toFixed(1)} errors=${errors.length}`);
  if (clicks >= 10) throw new Error(`too many clicks: ${clicks}`);
  if (secs > 180) throw new Error(`too slow: ${secs}s`);
  if (errors.length) throw new Error('console errors: ' + errors.join(' | '));
  console.log('FIRST-TIME OK');
} catch (e) {
  console.error('FIRST-TIME FAILED:', e.message, errors);
  await shot('failure').catch(() => {});
  process.exitCode = 1;
} finally { await browser.close(); }
