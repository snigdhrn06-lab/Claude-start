// Captures one screenshot per Judge Mode chapter (at its hold, or at times given on the
// command line) for visual review. Usage: node scripts/screenshots.mjs [dist] [t1 t2 ...]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const root = resolve(process.argv[2] && !/^[\d.]+$/.test(process.argv[2]) ? process.argv[2] : 'dist');
const times = process.argv.slice(2).filter((a) => /^[\d.]+$/.test(a)).map(Number);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = createServer(async (req, res) => {
  try {
    const p = join(root, decodeURIComponent((req.url || '/').split('?')[0]).replace(/\/$/, '/index.html'));
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(4179);

const out = resolve('shots');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const external = [];
page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4179') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) external.push(r.url()); });
page.on('console', (m) => { if (m.type() === 'error') console.log('console error:', m.text()); });
const t0 = Date.now();
await page.goto('http://localhost:4179/index.html');
await page.waitForFunction(() => window.__film, null, { timeout: 120000 });
console.log('ready in', ((Date.now() - t0) / 1000).toFixed(1), 's');
await page.mouse.move(1900, 10);
await page.evaluate(() => window.__film.hideControls());
// default: every chapter's hold (the yellow dot), where the whole board is on screen
const list = times.length ? times : (await page.evaluate(() => window.__film.holds)).map((h) => h + 0.6);
for (const t of list) {
  await page.evaluate((t) => window.__film.seek(t), t);
  await page.waitForTimeout(350);
  const f = join(out, `t${String(Math.round(t * 10)).padStart(5, '0')}.png`);
  await page.screenshot({ path: f });
  console.log('saved', f);
}
// fps sample: play for 3 s
const fps = await page.evaluate(async () => {
  return await new Promise((res) => { let n = 0; const s = performance.now(); const f = () => { n++; if (performance.now() - s < 2000) requestAnimationFrame(f); else res(n / 2); }; requestAnimationFrame(f); });
});
console.log('idle rAF fps', fps);
console.log('external requests:', external.length ? external : 'none');
await browser.close();
server.close();
