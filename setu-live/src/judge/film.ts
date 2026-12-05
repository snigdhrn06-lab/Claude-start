// Cuts: Full (≈6:50), Express (2:00) and Q&A clips. A cut is a list of segments, each a
// slice of a chapter's scene played over some real duration (which can compress it).
import { CHAPTERS } from './script';

export interface Segment { chapter: number; from: number; to: number; duration: number; title: string; num: string; summary: string; start: number }
export interface Cut { id: string; name: string; segments: Segment[]; total: number; titleCards: boolean }

function build(id: string, name: string, segs: Omit<Segment, 'start' | 'title' | 'num' | 'summary'>[], titleCards = true, titles?: string[]): Cut {
  let t = 0;
  const segments = segs.map((s, k) => {
    const ch = CHAPTERS[s.chapter];
    const seg: Segment = { ...s, start: t, title: titles?.[k] ?? ch.title, num: ch.num, summary: ch.summary };
    t += s.duration;
    return seg;
  });
  return { id, name, segments, total: t, titleCards };
}

export const FULL = build('full', 'Full', CHAPTERS.map((c, i) => ({ chapter: i, from: 0, to: c.duration, duration: c.duration })));

const EXPRESS_ORDER = [0, 1, 3, 5, 6, 7, 8, 10];
export const EXPRESS = build('express', 'Express', EXPRESS_ORDER.map((i) => ({ chapter: i, from: 0, to: CHAPTERS[i].duration, duration: CHAPTERS[i].express ?? CHAPTERS[i].duration })));

export const QA_CLIPS: Cut[] = [
  build('qa-npci', "What if NPCI won't share data?", [{ chapter: 5, from: 36, to: 62, duration: 26 }], false, ['Tier 1 alone']),
  build('qa-legal', 'Is it legal?', [{ chapter: 5, from: 60, to: 80, duration: 20 }], false, ['The privacy gate']),
  build('qa-gaming', "Won't agents game ₹100?", [{ chapter: 8, from: 12, to: 30, duration: 18 }], false, ['Ledger and back-check']),
  build('qa-pilot', 'Is the pilot big enough?', [{ chapter: 9, from: 8, to: 30, duration: 22 }], false, ['Power and the stop rule']),
  build('qa-fair', 'Is the model fair to women?', [{ chapter: 5, from: 24, to: 40, duration: 16 }], false, ['The five tests']),
];

export const CUTS: Cut[] = [FULL, EXPRESS, ...QA_CLIPS];

export function locate(cut: Cut, t: number): { seg: Segment; index: number; local: number; scene: number } {
  const tt = Math.max(0, Math.min(cut.total - 1e-6, t));
  let index = cut.segments.length - 1;
  for (let i = 0; i < cut.segments.length; i++) {
    const s = cut.segments[i];
    if (tt < s.start + s.duration) { index = i; break; }
  }
  const seg = cut.segments[index];
  const local = tt - seg.start;
  const scene = seg.from + (local / seg.duration) * (seg.to - seg.from);
  return { seg, index, local, scene };
}

export const fmtTime = (t: number) => {
  const s = Math.max(0, Math.floor(t));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
