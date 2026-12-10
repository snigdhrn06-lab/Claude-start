// Motion tokens for motion/react. Mirrors the CSS custom properties.
export const ease = {
  out: [0.16, 1, 0.3, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
  snap: [0.34, 1.56, 0.64, 1] as const,
};
export const dur = { micro: 0.12, small: 0.2, medium: 0.36, large: 0.6, cine: 1.1 };
export const spring = {
  ui: { type: 'spring', stiffness: 400, damping: 30 } as const,
  soft: { type: 'spring', stiffness: 180, damping: 22 } as const,
  bouncy: { type: 'spring', stiffness: 260, damping: 12 } as const,
};

/** Route change with the View Transitions API when available (plain swap otherwise). */
export function withViewTransition(fn: () => void) {
  const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (d.startViewTransition && document.documentElement.dataset.motion !== 'reduced') d.startViewTransition(fn);
  else fn();
}
