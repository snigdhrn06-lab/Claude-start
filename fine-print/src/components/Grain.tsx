/** Full-screen film grain (feTurbulence). Kills banding, adds the graded look. Never intercepts input. */
export function Grain() {
  return (
    <svg aria-hidden="true" focusable="false" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 100, opacity: 'var(--grain-opacity)' as unknown as number, mixBlendMode: 'overlay' }}>
      <filter id="fp-grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width="100%" height="100%" filter="url(#fp-grain)" />
    </svg>
  );
}
