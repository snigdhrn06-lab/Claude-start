import { motion, useReducedMotion } from 'motion/react'
import { useId } from 'react'

export type Mood = 'sleep' | 'idle' | 'smug' | 'think' | 'caught' | 'win'

const INK = '#050d2b'
const eyes: Record<Mood, { l: string; r: string } | null> = {
  sleep: { l: 'M88 152q17 14 34 0', r: 'M168 152q17 14 34 0' },
  win: { l: 'M88 158q17 -20 34 0', r: 'M168 158q17 -20 34 0' },
  idle: null, smug: null, think: null, caught: null,
}
const mouths: Record<Mood, string> = {
  sleep: 'M137 196a9 9 0 1 0 18 0a9 9 0 1 0 -18 0z',
  idle: 'M126 194q20 14 42 -2',
  smug: 'M122 198q26 14 50 -12',
  think: 'M134 200q12 -8 24 0',
  caught: 'M126 204q10 -14 20 0q10 -14 20 0',
  win: 'M118 188q28 8 56 0q-4 30 -28 30q-24 0 -28 -30z',
}
const brows: Record<Mood, { l: [number, number]; r: [number, number] }> = {
  // [lift, tilt]
  sleep: { l: [6, 0], r: [6, 0] }, idle: { l: [0, 0], r: [0, 0] }, smug: { l: [6, 8], r: [-9, -10] },
  think: { l: [-6, 6], r: [-2, -4] }, caught: { l: [-12, -16], r: [-12, 16] }, win: { l: [-7, -4], r: [-7, 4] },
}

/** Bunk, as drawn on the Round 1 deck: cobalt hoodie, messy fringe, permanent back-row confidence. */
export function Bunk({ mood = 'idle', className = '', arms = true }: { mood?: Mood; className?: string; arms?: boolean }) {
  const still = useReducedMotion()
  const id = useId()
  const closed = eyes[mood]
  const look = mood === 'think' ? { x: 5, y: -6 } : mood === 'smug' ? { x: -4, y: 1 } : { x: 0, y: 0 }
  const r = mood === 'caught' ? 13 : 10
  const spring = { type: 'spring' as const, stiffness: 260, damping: 18 }
  const body = still ? {} : mood === 'caught' ? { x: [0, -5, 5, -4, 4, 0], y: 0 } : mood === 'win' ? { y: [0, -12, 0, -6, 0], x: 0 } : { y: [0, 3, 0], x: 0 }
  const bodyT = mood === 'caught' ? { duration: 0.5 } : mood === 'win' ? { duration: 0.9 } : { duration: mood === 'sleep' ? 4.4 : 3.2, repeat: Infinity, ease: 'easeInOut' as const }

  return (
    <svg viewBox="0 0 290 330" className={className} role="img" aria-label={`Bunk the backbencher, ${{ sleep: 'asleep', idle: 'looking at you', smug: 'looking smug', think: 'thinking', caught: 'caught out', win: 'celebrating' }[mood]}`}>
      <defs><clipPath id={id}><path d="M66 140c0-62 32-88 79-88s79 26 79 88-20 96-79 96-79-34-79-96z" /></clipPath></defs>
      <motion.g animate={body} transition={bodyT}>
        <path d="M20 330c0-62 22-84 52-96C40 206 34 172 34 132 34 58 80 18 145 18s111 40 111 114c0 40-6 74-38 102 30 12 52 34 52 96z" fill="#0c33ad" />
        <path d="M46 132C46 68 88 30 145 30s99 38 99 102" fill="none" stroke="#3b68e8" strokeWidth="5" strokeLinecap="round" opacity=".55" />
        <path d="M66 140c0-62 32-88 79-88s79 26 79 88-20 96-79 96-79-34-79-96z" fill="#e8eeff" />
        <g clipPath={`url(#${id})`}><path d="M60 128C64 72 100 44 145 44s81 26 86 82c-20-3-36-10-44-24 0 10 2 14 5 20-22-2-38-10-46-26 1 9 1 13-2 18-24-4-54 2-84 14z" fill={INK} /></g>
        <motion.ellipse cx="82" cy="184" rx="13" ry="11" fill="#a9c4ff" animate={{ opacity: mood === 'caught' ? 1 : 0.75, scale: mood === 'caught' ? 1.25 : 1 }} />
        <motion.ellipse cx="208" cy="184" rx="13" ry="11" fill="#a9c4ff" animate={{ opacity: mood === 'caught' ? 1 : 0.75, scale: mood === 'caught' ? 1.25 : 1 }} />

        {closed ? (
          <g fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round"><path d={closed.l} /><path d={closed.r} /></g>
        ) : (
          <motion.g key="open" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} animate={still ? {} : { scaleY: [1, 1, 0.08, 1, 1] }} transition={{ duration: 4.2, times: [0, 0.46, 0.485, 0.51, 1], repeat: Infinity }}>
            <motion.g animate={look} transition={spring}>
              {[105, 185].map((cx) => (
                <g key={cx}><motion.circle cx={cx} cy="154" animate={{ r }} transition={spring} fill={INK} initial={false} /><circle cx={cx + 3.5} cy="150" r="3.2" fill="#fff" /></g>
              ))}
            </motion.g>
          </motion.g>
        )}
        {mood === 'smug' && <g fill="#e8eeff"><rect x="90" y="138" width="30" height="11" /><rect x="170" y="138" width="30" height="8" /></g>}
        {(['l', 'r'] as const).map((s) => {
          const x = s === 'l' ? 105 : 185
          const [lift, tilt] = brows[mood][s]
          return <motion.path key={s} d={`M${x - 14} 133q14 -7 28 0`} fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" initial={false} animate={{ y: lift, rotate: tilt }} transition={spring} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        })}
        <path d={mouths[mood]} fill={mood === 'sleep' || mood === 'win' ? INK : 'none'} stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        {mood === 'win' && <path d="M130 208q16 -8 32 0q-6 9 -16 9t-16 -9z" fill="#ffb51f" />}

        <g strokeLinecap="round"><path d="M118 250v44" stroke="#8fb4ff" strokeWidth="8" /><path d="M172 250v36" stroke="#8fb4ff" strokeWidth="8" /></g>
        <path d="M100 300h90v30h-90z" fill="#2450d2" />
      </motion.g>

      {arms && (
        <motion.g initial={false} animate={{ y: mood === 'win' ? -14 : mood === 'caught' ? -4 : 0 }} transition={spring}>
          <path d="M22 330c-6-30 14-44 44-40l34 6c14 3 14 26 0 27l-20 7z" fill="#1340c9" /><ellipse cx="104" cy="310" rx="15" ry="13" fill="#e8eeff" />
          <path d="M268 330c6-30-14-44-44-40l-34 6c-14 3-14 26 0 27l20 7z" fill="#1340c9" /><ellipse cx="186" cy="310" rx="15" ry="13" fill="#e8eeff" />
        </motion.g>
      )}
      {mood === 'caught' && <motion.path d="M232 92c10 14 12 20 12 26a12 12 0 0 1-24 0c0-6 2-12 12-26z" fill="#a9c4ff" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 8 }} transition={{ duration: 0.6 }} />}
      {mood === 'sleep' && ['M232 66h20l-20 24h20', 'M262 32h15l-15 18h15'].map((d, i) => (
        <motion.path key={d} d={d} fill="none" stroke="#8fb4ff" strokeWidth={6 - i} strokeLinecap="round" strokeLinejoin="round" animate={still ? {} : { opacity: [0, 1, 0], y: [8, -4, -14] }} transition={{ duration: 3, delay: i * 0.8, repeat: Infinity }} />
      ))}
      {mood === 'think' && [0, 1, 2].map((i) => (
        <motion.circle key={i} cx={236 + i * 17} cy={64 - i * 14} r={4 + i * 2} fill="#8fb4ff" animate={still ? {} : { opacity: [0.2, 1, 0.2] }} transition={{ duration: 1, delay: i * 0.18, repeat: Infinity }} />
      ))}
    </svg>
  )
}

/** Small round Bunk with the amber ring from the deck. */
export function BunkFace({ mood = 'smug', className = 'size-10' }: { mood?: Mood; className?: string }) {
  return (
    <span className={`inline-block shrink-0 overflow-hidden rounded-full bg-mist ring-[3px] ring-amber ${className}`} aria-hidden>
      <Bunk mood={mood} arms={false} className="mt-[4%] ml-[-4%] w-[108%]" />
    </span>
  )
}

/** The last bench, complete with compass-point graffiti. */
export function Bench({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 74" className={className} aria-hidden preserveAspectRatio="none">
      <rect x="0" y="0" width="420" height="22" rx="7" fill="#3f6bea" /><rect x="0" y="0" width="420" height="6" rx="3" fill="#7ea1ff" />
      <rect x="14" y="22" width="392" height="52" fill="#16349a" />
      <g fill="#0a1a55" opacity=".8" fontFamily="Kalam, cursive" fontWeight="700"><text x="44" y="56" fontSize="21" transform="rotate(-2 44 56)">Bunk was here</text><text x="286" y="55" fontSize="17" transform="rotate(3 286 55)">10 + 10 = 21</text></g>
    </svg>
  )
}
