import { useEffect, useMemo, useState } from 'react';
import { dailyScenario, istDate } from '../../engine';
import { QuarterGame } from '../../game/QuarterGame';
import { useProfile } from '../../progress/profile';
import { useSessions } from '../../game/session';
import { track } from '../../lib/analytics';

/** Same scenario for everyone on an IST date. One scored try; replays are practice. */
export function Daily() {
  const date = useMemo(() => istDate(), []);
  const { scenario, modifiers } = useMemo(() => dailyScenario(date), [date]);
  const key = `daily-${date}`;
  const [practice] = useState(() => !!useProfile.getState().daily[date] && !useSessions.getState().sessions[key]?.recorded);
  useEffect(() => { track('daily_view'); }, []);
  return (
    <QuarterGame key={key} cfg={{
      key, scenario, eyebrow: `Daily Desk · ${date}${practice ? ' · practice' : ''}`, title: modifiers.map((m) => m.name).join(' · '),
      hook: 'One scenario for everyone today. Your first try is the one that counts.', kind: 'daily', chapter: null, dailyDate: date, modifiers, practice,
    }} />
  );
}
export default Daily;
