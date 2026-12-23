import { useStore } from './store.ts'

/** Small synthesised sounds. Nothing plays before the first tap, and nothing depends on them. */
let ctx: AudioContext | undefined
const audio = () => {
  if (!useStore.getState().sound || typeof AudioContext === 'undefined') return
  if (!navigator.userActivation?.hasBeenActive) return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, at: number, len: number, { type = 'sine' as OscillatorType, vol = 0.08, to = freq } = {}) {
  const c = audio()
  if (!c) return
  const t = c.currentTime + at
  const o = c.createOscillator(), g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(to, t + len)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + len + 0.02)
}

function thud(vol = 0.25) {
  const c = audio()
  if (!c) return
  const n = c.createBufferSource()
  const buf = c.createBuffer(1, c.sampleRate * 0.12, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
  const f = c.createBiquadFilter(), g = c.createGain()
  f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = vol
  n.buffer = buf
  n.connect(f).connect(g).connect(c.destination)
  n.start()
}

export const play = {
  tap: () => tone(520, 0, 0.07, { type: 'triangle', vol: 0.05 }),
  pick: () => { tone(440, 0, 0.08, { type: 'triangle', vol: 0.07 }); tone(660, 0.05, 0.1, { type: 'triangle', vol: 0.06 }) },
  chai: (n: number) => { for (let i = 0; i < Math.min(n, 3); i++) tone(1500 + i * 240, i * 0.06, 0.16, { vol: 0.04 }) },
  lock: () => { for (let i = 0; i < 6; i++) tone(150 + i * 14, i * 0.11, 0.08, { type: 'triangle', vol: 0.09 }) },
  stamp: () => { thud(); tone(120, 0, 0.16, { vol: 0.2, to: 55 }) },
  right: () => [523, 659, 784].forEach((f, i) => tone(f, 0.08 + i * 0.09, 0.24, { type: 'triangle', vol: 0.09 })),
  wrong: () => { tone(330, 0.08, 0.2, { type: 'triangle', vol: 0.07, to: 294 }); tone(262, 0.26, 0.3, { type: 'triangle', vol: 0.07 }) },
  done: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.34, { type: 'triangle', vol: 0.08 })),
  notify: () => { tone(880, 0, 0.12, { vol: 0.05 }); tone(1175, 0.1, 0.2, { vol: 0.05 }) },
  swish: () => tone(300, 0, 0.14, { vol: 0.03, to: 700 }),
}
