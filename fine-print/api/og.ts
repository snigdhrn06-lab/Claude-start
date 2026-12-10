// Open Graph card for /r/:id links: an SVG rendered from the share payload (no user text beyond a 24-char name).
import type { VercelRequest, VercelResponse } from '@vercel/node';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function ogSvg(o: { title: string; value: number; stars: number; name: string }): string {
  const v = `${o.value >= 0 ? '+' : '−'}₹${Math.abs(o.value).toFixed(1)}L`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><radialGradient id="g" cx="80%" cy="15%" r="60%"><stop offset="0" stop-color="#FFB21E" stop-opacity=".28"/><stop offset="1" stop-color="#FFB21E" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="630" fill="#0B0D14"/><rect width="1200" height="630" fill="url(#g)"/>
<text x="72" y="100" fill="#F5F1E8" font-family="system-ui,sans-serif" font-size="44" font-weight="700">fine print</text>
<text x="72" y="170" fill="#A6A8BC" font-family="system-ui,sans-serif" font-size="32">${esc(o.title)}</text>
<text x="72" y="330" fill="${o.value >= 0 ? '#2EE6A6' : '#FF5A4F'}" font-family="ui-monospace,monospace" font-size="132" font-weight="700">${esc(v)}</text>
<text x="76" y="385" fill="#A6A8BC" font-family="system-ui,sans-serif" font-size="32">real profit to the bank</text>
<text x="72" y="500" fill="#FFB21E" font-family="system-ui,sans-serif" font-size="72">${'★'.repeat(o.stars)}${'☆'.repeat(3 - o.stars)}</text>
<text x="1128" y="560" fill="#F5F1E8" font-family="system-ui,sans-serif" font-size="32" text-anchor="end">${esc(o.name)} · can you beat it?</text>
</svg>`;
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  const q = req.query;
  const value = Math.max(-999, Math.min(999, Number(q.v) || 0));
  const stars = Math.max(0, Math.min(3, Math.round(Number(q.s) || 0)));
  const title = String(q.t ?? 'The Fine Print').slice(0, 40);
  const name = String(q.n ?? 'A player').slice(0, 24);
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
  res.status(200).send(ogSvg({ title, value, stars, name }));
}
