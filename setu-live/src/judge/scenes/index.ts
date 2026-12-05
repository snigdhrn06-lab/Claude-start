import type { SceneFn } from './types';
import { coldOpen, theQuiet, meetSunita, causes } from './scenesA';
import { theGap, cycle } from './scenesB';
import { route, visit, accountability, pilot, close } from './scenesC';

/** One scene per chapter, in chapter order. */
export const SCENES: SceneFn[] = [coldOpen, theQuiet, meetSunita, causes, theGap, cycle, route, visit, accountability, pilot, close];
