import type { JudgeData } from '../sim/world';
import type { Role, Mode } from '../store';

/** Where "Pause and explore" lands for each chapter: same simulated month, same entity. */
export function exploreTarget(chapter: number, sceneT: number, data: JudgeData): { role: Role; month: number; focusAccount: number | null; focusAgent: number | null; mode?: Mode } {
  const S = data.sunita;
  switch (chapter) {
    case 0:
    case 2:
    case 3:
      return { role: 'hub', month: 25, focusAccount: null, focusAgent: null };
    case 1:
      return { role: 'analyst', month: 25, focusAccount: S.i, focusAgent: null };
    case 4:
      return { role: 'analyst', month: 25, focusAccount: null, focusAgent: null };
    case 5:
      return { role: 'agent', month: S.visitMonth, focusAccount: S.i, focusAgent: S.agentId };
    case 6:
      return { role: 'sunita', month: Math.min(42, S.visitMonth + Math.max(0, Math.floor((sceneT - 5) / 1.2))), focusAccount: S.i, focusAgent: S.agentId };
    case 7:
      return { role: 'hub', month: 42, focusAccount: null, focusAgent: data.ledger.agentId };
    default:
      return { role: 'hub', month: 42, focusAccount: null, focusAgent: null };
  }
}
