// Optional audio: public/audio/music.mp3 (bed) and public/audio/chNN.mp3 (narration per chapter).
// The film works perfectly without any of these files.
import { Howl } from 'howler';
import { CHAPTERS } from './script';

let music: Howl | null = null;
const narr = new Map<number, Howl>();
let ready = false;
let current = -1;

export function initAudio() {
  if (ready || typeof window === 'undefined' || location.protocol === 'file:') return;
  ready = true;
  const base = './audio/';
  // only create players for files that exist, so a missing file never logs an error
  const exists = (u: string) => fetch(u, { method: 'HEAD' }).then((r) => r.ok && !(r.headers.get('content-type') ?? '').includes('text/html')).catch(() => false);
  exists(base + 'music.mp3').then((ok) => { if (ok) music = new Howl({ src: [base + 'music.mp3'], loop: true, volume: 0.35, html5: true, onloaderror: () => { music = null; } }); });
  CHAPTERS.forEach((c, i) => {
    const u = base + `ch${c.num}.mp3`;
    exists(u).then((ok) => { if (ok) narr.set(i, new Howl({ src: [u], volume: 1, html5: true, onloaderror: () => { narr.delete(i); } })); });
  });
}

/** Keep audio in step with the film clock. Called on play, pause, seek and chapter change. */
export function syncAudio(playing: boolean, chapter: number, sceneT: number, speed: number, enabled: boolean) {
  if (!ready) return;
  const on = playing && enabled;
  if (music) {
    if (on && !music.playing()) music.play();
    if (!on && music.playing()) music.pause();
  }
  if (current !== chapter) {
    narr.forEach((h) => h.stop());
    current = chapter;
  }
  const h = narr.get(chapter);
  if (!h || h.state() !== 'loaded') return;
  h.rate(speed);
  if (on) {
    const dur = h.duration();
    if (sceneT < dur) {
      if (!h.playing()) { h.seek(sceneT); h.play(); }
      else if (Math.abs((h.seek() as number) - sceneT) > 0.35) h.seek(sceneT);
    }
  } else if (h.playing()) h.pause();
}

export function stopAudio() {
  music?.pause();
  narr.forEach((h) => h.stop());
  current = -1;
}
