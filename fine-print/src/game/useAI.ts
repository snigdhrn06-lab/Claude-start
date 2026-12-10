import { useEffect } from 'react';
import { useStore } from '../state/store';
import { checkHealth } from '../ai/client';

/** AI availability, checked once per session. Everything works without it (scripted, labelled). */
export function useAIAvailable(): boolean {
  const ai = useStore((s) => s.ai);
  const setAI = useStore((s) => s.setAI);
  useEffect(() => { if (!ai.checked) checkHealth().then((ok) => setAI({ checked: true, available: ok })); }, [ai.checked, setAI]);
  return ai.available;
}
