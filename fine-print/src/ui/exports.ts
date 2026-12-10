import { ACTIONS, type GameState } from '../engine';
import type { AppState } from '../state/store';
import { fullCycle } from './derive';

function download(name: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportJSON(st: AppState) {
  const fc = fullCycle(st.game);
  const out = {
    app: 'The Fine Print', version: 1, seed: st.seed, exportedAt: new Date().toISOString(),
    plans: st.plans, predictions: st.predictions,
    quarters: st.game.results.map((r) => ({
      quarter: r.quarter, premium: r.desk.premium, bonusTotal: r.desk.bonusTotal, recognisedValue: r.desk.trueValue, fullCycleValue: fc[r.quarter],
      gamingFlags: r.gamingFlags, concepts: r.conceptsEncountered, endProvision: r.desk.endProvision ?? null,
      rms: r.rms.map((x) => ({ id: x.rmId, name: x.name, allocation: x.allocation, timing: x.timing, premium: x.premium, accounts: x.measuredAccounts, csat: x.csat, score: x.score, bonus: x.bonus, worth: x.trueValueOrigin, reasons: x.reasons, resigned: x.resigned })),
    })),
    totalTrueValue: st.game.results.at(-1)?.cumulativeTrueValue ?? null,
    interviews: st.interviews, postmortem: { questions: st.postmortem.questions, answers: st.postmortem.answers, reflection: st.postmortem.reflection, feedback: st.postmortem.feedback },
  };
  download(`fine-print-seed${st.seed}.json`, JSON.stringify(out, null, 2), 'application/json');
}

const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function exportCSV(game: GameState, seed: number) {
  const head = ['seed', 'quarter', 'rm', ...ACTIONS, 'timing', 'premium', 'accounts_counted', 'zero_balance_accounts', 'unsuitable_premium', 'csat', 'score', 'bonus', 'pay', 'worth_full_cycle', 'reasons', 'resigned'];
  const rows = game.results.flatMap((r) => r.rms.map((x) => [
    seed, r.quarter, x.name, ...ACTIONS.map((a) => x.allocation[a]), x.timing, x.premium.toFixed(2), x.measuredAccounts.toFixed(1), x.ghostAccounts.toFixed(1), x.unsuitable.toFixed(2),
    x.csat.toFixed(1), x.score.toFixed(3), x.bonus.toFixed(3), x.pay.toFixed(3), x.trueValueOrigin.toFixed(3), x.reasons.join(' '), x.resigned,
  ]));
  download(`fine-print-seed${seed}.csv`, [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n'), 'text/csv');
}
