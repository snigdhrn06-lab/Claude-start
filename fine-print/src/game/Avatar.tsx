// Layered SVG avatars. State comes from engine data (what the RM actually did), never from chance.
import type { RMQuarterResult } from '../engine';
import s from './Avatar.module.css';

export type AvatarState = 'idle' | 'typing' | 'oncall' | 'celebrating' | 'sweating' | 'sheepish' | 'annoyed' | 'packing';

const LOOK: Record<string, { skin: string; hair: string; style: number }> = {
  ananya: { skin: '#c68863', hair: '#1d1410', style: 0 },
  rohan: { skin: '#a86f4c', hair: '#c9c4bb', style: 1 },
  farah: { skin: '#d49a74', hair: '#2a1a14', style: 2 },
  vikram: { skin: '#9c6644', hair: '#15100d', style: 3 },
  meera: { skin: '#b97d58', hair: '#231812', style: 4 },
  joseph: { skin: '#8a5a3c', hair: '#2b211b', style: 5 },
};
const rookieLook = { skin: '#b07a55', hair: '#221a15', style: 3 };

export const rmColor = (id: string) => (LOOK[id] ? `var(--rm-${id})` : 'var(--rm-rookie)');
export const firstName = (name: string) => name.split(' ')[0];

const HAIR = [
  'M18 25c0-11 7-17 14-17s14 6 14 17c-3-6-8-9-14-9s-11 3-14 9z M17 25c-2 8 0 16 2 20l3-1c-2-6-3-12-2-18z M47 25c2 8 0 16-2 20l-3-1c2-6 3-12 2-18z', // long
  'M19 22c1-8 7-12 13-12s12 4 13 12c-4-3-8-4-13-4s-9 1-13 4z', // short grey
  'M17 26c0-12 7-18 15-18s15 6 15 18c-2-2-3-6-6-8-4 2-12 3-18 1-3 2-5 5-6 7z M45 22c4 4 6 14 3 24l-4-2c2-6 2-14 1-22z', // side sweep, long
  'M19 23c0-8 6-13 13-13s13 5 13 13c-3-4-7-5-13-5s-10 1-13 5z M21 17c3-4 8-6 11-6', // crop
  'M17 27c0-12 7-19 15-19s15 7 15 19l-3-6c-3-3-7-4-12-4s-9 1-12 4z M32 7a5 5 0 1 1 0.1 0z', // bun
  'M19 23c0-9 6-13 13-13s13 4 13 13c-2-2-5-3-6-3-2 2-6 2-8 0-3 0-8 1-12 3z', // curly top
];

export function stateFor(rm: RMQuarterResult | undefined, { reveal = false }: { reveal?: boolean } = {}): AvatarState {
  if (!rm) return 'idle';
  if (rm.resigned) return 'packing';
  const a = rm.allocation;
  if (reveal) {
    if (a.GHOST + a.PUSH >= 3) return rm.trueValueOrigin < 0 ? 'sheepish' : 'sweating';
    if (rm.bonus < 0.3 && rm.trueValueOrigin > 0) return 'annoyed';
    if (rm.trueValueOrigin > 0) return 'celebrating';
    return 'idle';
  }
  const top = (Object.entries(a) as [string, number][]).sort((x, y) => y[1] - x[1])[0][0];
  if (top === 'GHOST') return 'sweating';
  if (top === 'PUSH' || top === 'SERV') return 'oncall';
  if (top === 'COAST') return 'idle';
  if (top === 'REF') return 'celebrating';
  return 'typing';
}

export function Avatar({ id, name, size = 64, state = 'idle', ring = false, title }: { id: string; name: string; size?: number; state?: AvatarState; ring?: boolean; title?: string }) {
  const look = LOOK[id] ?? rookieLook;
  const mouth = state === 'celebrating' ? 'M27 36c2 4 8 4 10 0' : state === 'annoyed' ? 'M27 38c2-2 8-2 10 0' : state === 'oncall' ? 'M30 36a2 2 0 1 0 4 0a2 2 0 1 0-4 0' : state === 'sheepish' ? 'M28 37c2 1 6 1 8-1' : state === 'sweating' ? 'M27 37h10' : 'M28 36c2 2 6 2 8 0';
  return (
    <svg className={`${s.av} ${s[state]} ${ring ? s.ring : ''}`} width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={title ?? `${name}, ${state.replace('oncall', 'on a call').replace('packing', 'packing up')}`} style={{ ['--c' as string]: rmColor(id) }}>
      <circle cx="32" cy="32" r="31" className={s.bg} />
      <g className={s.body}>
        <path d="M10 64c1-12 10-18 22-18s21 6 22 18z" fill="var(--c)" />
        <path d="M27 46l5 6 5-6" fill="none" stroke="rgba(0,0,0,.25)" strokeWidth="2" strokeLinecap="round" />
        {state === 'celebrating' && <path className={s.arms} d="M14 52l-6-16M50 52l6-16" stroke="var(--c)" strokeWidth="6" strokeLinecap="round" />}
        <g className={s.head}>
          <rect x="28" y="38" width="8" height="8" rx="3" fill={look.skin} />
          <ellipse cx="32" cy="28" rx="12" ry="13.5" fill={look.skin} />
          <path d={HAIR[look.style]} fill={look.hair} />
          {state === 'annoyed' ? (<><path d="M24 23l5 2M40 23l-5 2" stroke="#1a120c" strokeWidth="1.6" strokeLinecap="round" /><circle cx="27" cy="28" r="1.5" fill="#1a120c" /><circle cx="37" cy="28" r="1.5" fill="#1a120c" /></>)
            : state === 'celebrating' ? (<path d="M25 28c1-2 3-2 4 0M35 28c1-2 3-2 4 0" stroke="#1a120c" strokeWidth="1.6" fill="none" strokeLinecap="round" />)
            : (<g className={s.eyes}><circle cx="27" cy="28" r="1.6" fill="#1a120c" /><circle cx="37" cy="28" r="1.6" fill="#1a120c" /></g>)}
          {state === 'sheepish' && <><circle cx="24" cy="33" r="2.5" fill="#ff7a7a" opacity=".45" /><circle cx="40" cy="33" r="2.5" fill="#ff7a7a" opacity=".45" /></>}
          <path d={mouth} fill={state === 'oncall' ? '#1a120c' : 'none'} stroke="#1a120c" strokeWidth="1.6" strokeLinecap="round" />
          {state === 'sweating' && <path className={s.drop} d="M44 20c2 3 3 5 1.5 6.5S42 27 42 25s1-3 2-5z" fill="#6fd0ff" />}
          {state === 'oncall' && <rect className={s.phone} x="41" y="24" width="5" height="11" rx="2" fill="#20242f" stroke="#5a6070" />}
        </g>
        {state === 'packing' && <g className={s.box}><rect x="18" y="46" width="28" height="16" rx="2" fill="#b08a5a" /><path d="M18 50h28" stroke="#7d6040" strokeWidth="1.5" /></g>}
        {state === 'typing' && <rect className={s.laptop} x="18" y="54" width="28" height="9" rx="2" fill="#2a3040" stroke="#4a5266" />}
      </g>
    </svg>
  );
}
