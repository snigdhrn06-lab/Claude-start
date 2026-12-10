// 1200×630 share card drawn on a canvas (Open Graph size). Fonts fall back to the system stack.
export async function drawCard(o: { kind: 'daily' | 'chapter'; id: string; stars: number; value: number; grid: string; name: string }): Promise<Blob | null> {
  const c = document.createElement('canvas');
  c.width = 1200; c.height = 630;
  const g = c.getContext('2d');
  if (!g) return null;
  const bg = g.createLinearGradient(0, 0, 0, 630);
  bg.addColorStop(0, '#0B0D14'); bg.addColorStop(1, '#141824');
  g.fillStyle = bg; g.fillRect(0, 0, 1200, 630);
  const glow = g.createRadialGradient(980, 120, 10, 980, 120, 420);
  glow.addColorStop(0, 'rgba(255,178,30,0.25)'); glow.addColorStop(1, 'rgba(255,178,30,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 1200, 630);
  g.fillStyle = '#F5F1E8';
  g.font = '700 40px "Bricolage Grotesque Variable", system-ui, sans-serif';
  g.fillText('fine print', 72, 96);
  g.fillStyle = '#FFB21E'; g.beginPath(); g.arc(104, 56, 7, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#A6A8BC';
  g.font = '500 30px "Onest Variable", system-ui, sans-serif';
  g.fillText(o.kind === 'daily' ? `Daily Desk · ${o.id}` : `Chapter ${o.id}`, 72, 160);
  g.fillStyle = o.value >= 0 ? '#2EE6A6' : '#FF5A4F';
  g.font = '700 120px "Geist Mono Variable", ui-monospace, monospace';
  g.fillText(`${o.value >= 0 ? '+' : '−'}₹${Math.abs(o.value).toFixed(1)}L`, 72, 310);
  g.fillStyle = '#A6A8BC'; g.font = '500 30px "Onest Variable", system-ui, sans-serif';
  g.fillText('real profit to the bank', 76, 360);
  g.font = '64px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  g.fillText('⭐'.repeat(o.stars) + '☆'.repeat(3 - o.stars), 72, 460);
  g.font = '48px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  g.fillText(o.grid.split('\n')[0], 72, 545);
  g.fillStyle = '#F5F1E8'; g.font = '600 30px "Onest Variable", system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillText(o.name, 1128, 545);
  g.fillStyle = '#A6A8BC'; g.fillText('Can you beat it?', 1128, 590);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
}
