// Screenshots at three sizes for visual QA. Usage: node e2e/screenshots.mjs [baseUrl]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] ?? 'http://localhost:4173';
const OUT = process.env.SHOTS_DIR ?? 'e2e/shots/sizes';
mkdirSync(OUT, { recursive: true });
const sizes = [[1440, 900], [1024, 768], [390, 844]];
const browser = await chromium.launch();
const errors = [];
for (const [w, h] of sizes) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
  page.on('pageerror', (e) => errors.push(`${w}: ${e}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${w}: ${m.text()}`); });
  await page.goto(`${BASE}/?seed=20261215`); await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/?seed=20261215`);
  await page.screenshot({ path: `${OUT}/${w}-intro.png` });
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.screenshot({ path: `${OUT}/${w}-briefing.png`, fullPage: true });
  await page.getByRole('button', { name: 'Open the plan desk' }).click();
  await page.screenshot({ path: `${OUT}/${w}-plan.png`, fullPage: true });
  await page.goto(`${BASE}/?demo=1`);
  await page.getByText('Quarter 1 · Results').waitFor();
  await page.screenshot({ path: `${OUT}/${w}-results.png`, fullPage: true });
  await page.getByRole('button', { name: 'Investigate: interview your RMs' }).click();
  await page.screenshot({ path: `${OUT}/${w}-investigate.png`, fullPage: true });
  // Overflow check: nothing wider than the viewport
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (over > 1) errors.push(`${w}: horizontal overflow ${over}px on investigate`);
  await page.goto(`${BASE}/?demo=1`);
  const over2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (over2 > 1) errors.push(`${w}: horizontal overflow ${over2}px on results`);
}
await browser.close();
console.log(errors.length ? 'ISSUES:\n' + errors.join('\n') : 'SCREENSHOTS OK');
