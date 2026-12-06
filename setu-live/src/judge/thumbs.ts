import { FilmRenderer } from './frame';
import { FULL } from './film';
import type { JudgeData } from '../sim/world';
import type { SceneCache } from './scenes/types';

let thumbs: string[] | null = null;

/** One thumbnail per chapter, rendered at its finished board (the hold). */
export function chapterThumbs(data: JudgeData, cache: SceneCache): string[] {
  if (thumbs) return thumbs;
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 216;
  const r = new FilmRenderer(c);
  thumbs = FULL.segments.map((s) => {
    r.render(FULL, s.start + s.hold + 0.5, data, cache, { captions: false, captionLift: 0, grain: false });
    return c.toDataURL('image/jpeg', 0.82);
  });
  return thumbs;
}
