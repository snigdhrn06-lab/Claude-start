// Screenshots of the non-film modes. Usage: node scripts/app-shots.mjs [dist]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const root = resolve(process.argv[2] || 'dist');
const only = process.argv.slice(3);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = createServer(async (req, res) => {
  try {
    const p = join(root, decodeURIComponent((req.url || '/').split('?')[0]).replace(/\/$/, '/index.html'));
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(4180);
const out = resolve('shots');
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) console.log('console error:', m.text()); });
page.on('pageerror', (e) => console.log('page error:', e.message));
const shots = [
  ['analyst', 'console', async () => {}],
  ['account', 'console', async () => { await page.locator('tbody tr.clickable').first().click(); await page.waitForTimeout(900); }],
  ['hub', 'console', async () => { await page.getByText('State hub · SLBC').click(); await page.waitForTimeout(1500); }],
  ['export', 'console', async () => { await page.getByText('State hub · SLBC').click(); await page.getByText('Export coded flags').click(); await page.waitForTimeout(1500); }],
  ['agent', 'console', async () => { await page.getByText('Agent work list').click(); await page.waitForTimeout(1200); await page.locator('button:has-text("Sunita (synthetic)")').first().click(); await page.waitForTimeout(400); }],
  ['agent-hi', 'console', async () => { await page.getByText('Agent work list').click(); await page.waitForTimeout(800); await page.getByText('हिन्दी').click(); await page.waitForTimeout(400); }],
  ['sunita', 'console', async () => { await page.getByRole('button', { name: 'Sunita', exact: true }).click(); await page.waitForTimeout(1200); }],
  ['run', 'console', async () => { await page.getByRole('button', { name: /Run month/ }).click(); await page.waitForTimeout(1100); }],
  ['sandbox', 'sandbox', async () => { await page.waitForTimeout(6000); }],
  ['evidence', 'evidence', async () => {}],
  ['evidence2', 'evidence', async () => { await page.mouse.wheel(0, 1600); await page.waitForTimeout(500); }],
];
for (const [name, mode, act] of shots) {
  if (only.length && !only.includes(name)) continue;
  await page.goto(`http://localhost:4180/index.html?mode=${mode}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  try { await act(); } catch (e) { console.log(name, 'action failed', e.message.split('\n')[0]); }
  await page.mouse.move(1000, 1070);
  await page.screenshot({ path: join(out, `app-${name}.png`) });
  console.log('saved', name);
}
await browser.close();
server.close();
