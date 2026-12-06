// Cuts: Full (builds that stop on each chapter's hold), Express (exactly 2:00) and Q&A clips.
// A cut is a list of segments, each a slice of a chapter's scene played over some real
// duration (Express compresses it). Every segment has a hold: the moment its board is
// complete. The yellow chapter dot sits on that moment.
import { CHAPTERS } from './script';

export interface Segment {
  chapter: number; from: number; to: number; duration: number; start: number;
  title: string; num: string; summary: string;
  hold: number; // real seconds from the segment start to its hold
}
export interface Cut { id: string; name: string; segments: Segment[]; total: number; titleCards: boolean; autoHold: boolean }

type SegIn = { chapter: number; from: number; to: number; duration: number };

function build(id: string, name: string, segs: SegIn[], o: { titleCards?: boolean; autoHold?: boolean; titles?: string[] } = {}): Cut {
  let t = 0;
  const segments = segs.map((s, k) => {
    const ch = CHAPTERS[s.chapter];
    const k2 = s.duration / (s.to - s.from);
    const hold = Math.min(s.duration - 0.05, Math.max(0, (ch.build - s.from) * k2));
    const out: Segment = { ...s, start: t, title: o.titles?.[k] ?? ch.title, num: ch.num, summary: ch.summary, hold };
    t += s.duration;
    return out;
  });
  return { id, name, segments, total: t, titleCards: o.titleCards ?? true, autoHold: o.autoHold ?? false };
}

export const FULL = build('full', 'Full', CHAPTERS.map((c, i) => ({ chapter: i, from: 0, to: c.build + c.linger, duration: c.build + c.linger })), { autoHold: true });

// Express: every chapter, builds compressed, a short beat on each finished board. Exactly 120 s.
const EXPRESS_TAIL = 1;
const EXPRESS_K = 120 / CHAPTERS.reduce((s, c) => s + c.build + EXPRESS_TAIL, 0);
export const EXPRESS = build('express', 'Express', CHAPTERS.map((c, i) => ({ chapter: i, from: 0, to: c.build + EXPRESS_TAIL, duration: (c.build + EXPRESS_TAIL) * EXPRESS_K })));

const clip = (id: string, name: string, chapter: number, title: string) =>
  build(id, name, [{ chapter, from: 0, to: CHAPTERS[chapter].build + 4, duration: CHAPTERS[chapter].build + 4 }], { titleCards: false, titles: [title], autoHold: true });

export const QA_CLIPS: Cut[] = [
  clip('qa-fair', 'Is the model fair to women?', 4, 'The five tests and the privacy gate'),
  clip('qa-fix', 'Why not one fix for everyone?', 5, 'Cause, fix, rail'),
  clip('qa-gaming', "Won't agents game ₹100?", 7, 'Paid only for use, with back-checks'),
  clip('qa-pilot', 'Is the pilot big enough?', 8, 'Pilot design and budget'),
  clip('qa-stop', "What if it doesn't work?", 9, 'The stop rule'),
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

/** Absolute time of each segment's hold (the yellow dots). */
export const holdTimes = (cut: Cut) => cut.segments.map((s) => s.start + s.hold);

export const fmtTime = (t: number) => {
  const s = Math.max(0, Math.floor(t));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
