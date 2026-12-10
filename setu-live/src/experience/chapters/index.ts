import type { ComponentType } from 'react';
import type { ChapterProps } from './types';
import { Ch00Gap } from './Ch00Gap';
import { Ch01Sunita } from './Ch01Sunita';
import { Ch02Blind } from './Ch02Blind';
import { Ch03Engine } from './Ch03Engine';
import { Ch04Signals } from './Ch04Signals';
import { Ch05Privacy } from './Ch05Privacy';
import { Ch06Fix } from './Ch06Fix';
import { Ch07SunitaSetu } from './Ch07SunitaSetu';
import { Ch08Pilot } from './Ch08Pilot';
import { Ch09Payoff } from './Ch09Payoff';

/** One component per chapter, in the order of CHAPTERS in ../meta. */
export const CHAPTER_VIEWS: ComponentType<ChapterProps>[] = [Ch00Gap, Ch01Sunita, Ch02Blind, Ch03Engine, Ch04Signals, Ch05Privacy, Ch06Fix, Ch07SunitaSetu, Ch08Pilot, Ch09Payoff];
