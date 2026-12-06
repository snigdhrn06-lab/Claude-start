import type { SceneFn } from './types';
import { evidenceCh, gapCh, problemCh, titleCh } from './deck1';
import { fixCh, payCh, setuCh, sunitaCh } from './deck2';
import { closeCh, impactCh, pilotCh } from './deck3';

export const SCENES: SceneFn[] = [titleCh, problemCh, evidenceCh, gapCh, setuCh, fixCh, sunitaCh, payCh, pilotCh, impactCh, closeCh];
