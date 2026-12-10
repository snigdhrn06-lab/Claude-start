// Visual QA: every route at 1440×900, 1024×768, 390×844 in dark and light. Usage: node e2e/shots-v2.mjs [base] [routes,comma]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] ?? 'http://localhost:4173';
const ROUTES = (process.argv[3] ?? '/,/play,/play/tutorial,/play/c/1,/play/c/2,/daily,/codex,/profile,/leaderboard,/help,/educators,/settings,/privacy,/nope').split(',');
const OUT = process.env.SHOTS_DIR ?? 'e2e/shots/v2';
mkdirSync(OUT, { recursive: true });
const sizes = [[1440, 900], [1024, 768], [390, 844]];
const themes = (process.env.THEMES ?? 'dark,light').split(',');
const browser = await chromium.launch();
const issues = [];
for (const theme of themes) for (const [w, h] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await ctx.addInitScript((t) => { localStorage.setItem('fp-settings-v1', JSON.stringify({ theme: t, motion: 'reduced', sound: false })); if (!localStorage.getItem('fp-profile-v1')) localStorage.setItem('fp-profile-v1', JSON.stringify({ educator: true, tutorialDone: true })); }, theme);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => issues.push(`${theme} ${w} pageerror: ${e}`));
  page.on('console', (m) => { if (m.type() === 'error') issues.push(`${theme} ${w} console: ${m.text()}`); });
  for (const r of ROUTES) {
    await page.goto(BASE + r, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const name = (r === '/' ? 'landing' : r.replace(/\//g, '_').replace(/^_/, '')) || 'root';
    await page.screenshot({ path: `${OUT}/${theme}-${w}-${name}.png`, fullPage: true });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (over > 1) issues.push(`${theme} ${w} ${r}: horizontal overflow ${over}px`);
  }
  await ctx.close();
}
await browser.close();
console.log(issues.length ? 'ISSUES:\n' + issues.join('\n') : 'SHOTS OK');
