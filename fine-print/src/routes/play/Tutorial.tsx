import { useEffect } from 'react';
import { CHAPTERS } from '../../engine';
import { QuarterGame } from '../../game/QuarterGame';
import { track } from '../../lib/analytics';

const ch = CHAPTERS[0];
const CFG = {
  key: 'ch0', scenario: ch.scenario, target: ch.target, eyebrow: 'Tutorial · Chapter 0', title: 'First day', hook: 'Ananya and Vikram. One dial: how much of their bonus pays for new accounts.',
  kind: 'tutorial' as const, chapter: 0, next: { label: 'Start Chapter 1: The desk', to: '/play/c/1' },
};

export function Tutorial() {
  useEffect(() => { track('tutorial_start'); }, []);
  return <QuarterGame cfg={CFG} />;
}
export default Tutorial;
