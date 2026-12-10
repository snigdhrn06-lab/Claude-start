// Renders PNG icons and the default Open Graph image from SVG/HTML with the bundled Chromium.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const svg = readFileSync('public/icon.svg', 'utf8');
const b = await chromium.launch();
const p = await b.newPage();
for (const [size, name, pad] of [[192, 'icon-192.png', 0], [512, 'icon-512.png', 0], [512, 'icon-maskable-512.png', 64], [180, 'apple-touch-icon.png', 0]]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<body style="margin:0;background:#0B0D14;display:grid;place-items:center;height:100vh"><div style="width:${size - pad * 2}px;height:${size - pad * 2}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body>`);
  await p.screenshot({ path: `public/${name}` });
}
await p.setViewportSize({ width: 1200, height: 630 });
await p.setContent(`<body style="margin:0;width:1200px;height:630px;background:radial-gradient(60% 70% at 85% 10%,rgba(255,178,30,.28),transparent),#0B0D14;color:#F5F1E8;font-family:system-ui,sans-serif;display:grid;align-content:center;padding:0 80px;box-sizing:border-box">
<div style="font-size:30px;color:#A6A8BC;letter-spacing:.2em;text-transform:uppercase">The Fine Print</div>
<div style="font-size:96px;font-weight:800;line-height:.95;letter-spacing:-.03em;margin-top:24px">Your team reads<br>the fine print.</div>
<div style="font-size:34px;color:#A6A8BC;margin-top:28px">Write a bonus plan. Watch six very clever employees game it.</div>
<div style="display:flex;gap:18px;margin-top:44px;font-size:28px"><span style="background:#FFB21E;color:#1a1205;padding:14px 28px;border-radius:18px;font-weight:700">Play free · 3 min</span></div></body>`);
await p.screenshot({ path: 'public/og.png' });
await b.close();
console.log('icons ok');
