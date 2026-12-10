// Colours. Gold is used only for what matters: money moving, accounts in use, the current chapter.
export const C = {
  ink950: '#04060D', ink900: '#070B18', ink800: '#0B1124', ink700: '#141B33',
  paper: '#F4EFE6', mute: '#8B93A7', gold: '#F6B94A', goldSoft: '#FFE0A0', teal: '#35D0BA', ember: '#EF5350', blue: '#5B7CFF', green: '#63E6A5',
  line: 'rgba(255,255,255,0.10)',
};
export type RGB = [number, number, number];
export const RGB = {
  gold: [246, 185, 74] as RGB,
  goldSoft: [255, 224, 160] as RGB,
  ember: [239, 83, 80] as RGB,
  grey: [92, 98, 118] as RGB,
  teal: [53, 208, 186] as RGB,
  blue: [91, 124, 255] as RGB,
  paper: [244, 239, 230] as RGB,
  green: [99, 230, 165] as RGB,
};
/** One colour per cause (gold is never a cause colour). */
export const CAUSE_COLORS = ['#FF8A65', '#B388FF', '#5B7CFF', '#7FD1FF', '#FF5C8A', '#8B93A7'];
export const CAUSE_RGB: RGB[] = [[255, 138, 101], [179, 136, 255], [91, 124, 255], [127, 209, 255], [255, 92, 138], [139, 147, 167]];
export const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
export const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
export const FONT = {
  display: '"Inter Variable", system-ui, sans-serif',
  body: '"Inter Variable", system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
  deva: '"Noto Sans Devanagari", sans-serif',
};
