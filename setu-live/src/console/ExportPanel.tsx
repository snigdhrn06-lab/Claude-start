import { motion } from 'framer-motion';
import { Icon } from '../ui/Icon';
import { fmt, useSim } from './common';
import { CAUSE_LABEL } from '../sim/assumptions';

export function ExportPanel({ month, onClose }: { month: number; onClose: () => void }) {
  const e = useSim((api) => api.exportFlags(month), [month]);
  const json = e ? JSON.stringify({ month: e.month, k: e.k, schema: 'setu.coded_flags.v1', flags: e.rows.slice(0, 6) }, null, 2) : '';
  const download = () => {
    if (!e) return;
    const blob = new Blob([JSON.stringify({ month: e.month, k: e.k, schema: 'setu.coded_flags.v1', synthetic: true, flags: e.rows }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `setu-coded-flags-month-${e.month}-synthetic.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-40 bg-black/60 flex items-center justify-center p-10" onClick={onClose}>
      <motion.div initial={{ y: 24, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24 }} className="glass rounded-3xl w-[1300px] max-h-full overflow-auto p-8" onClick={(ev) => ev.stopPropagation()}>
        <div className="flex items-center gap-4">
          <div className="text-[26px] font-extrabold">Coded flags leaving the bank · month {month}</div>
          <div className="flex-1" />
          <button className="btn btn-teal" onClick={download}><Icon name="arrowRight" size={16} /> Download JSON (synthetic)</button>
          <button className="btn" onClick={onClose}><Icon name="cross" size={16} /> Close</button>
        </div>
        {!e ? <div className="text-mute mt-4">Building the file</div> : (
          <div className="grid grid-cols-2 gap-6 mt-5">
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="panel p-4"><div className="kpi-label">Flags released</div><div className="text-[30px] font-extrabold text-gold">{fmt(e.released)}</div></div>
                <div className="panel p-4"><div className="kpi-label">Cells held back</div><div className="text-[30px] font-extrabold">{fmt(e.suppressedCells)}</div><div className="text-[16px] text-mute">{fmt(e.suppressedAccounts)} accounts</div></div>
                <div className="panel p-4"><div className="kpi-label">Rule</div><div className="text-[30px] font-extrabold">k = {e.k}</div><div className="text-[16px] text-mute">per village × cause</div></div>
              </div>
              <div className="panel p-4">
                <div className="text-[18px] font-bold">Never leaves the bank</div>
                <div className="flex flex-wrap gap-2 mt-2">{e.fieldsDropped.map((f) => <span key={f} className="rounded-md px-2 py-0.5 text-[16px] border border-ember/40 text-ember line-through decoration-1">{f}</span>)}</div>
                <div className="text-[16px] text-mute mt-2">The coded id is salted and changes every month, so it cannot be joined across months outside the bank.</div>
              </div>
              <pre className="panel p-4 mono text-[16px] leading-snug overflow-auto max-h-[420px] whitespace-pre-wrap">{json}</pre>
            </div>
            <div className="panel p-4 min-w-0">
              <div className="text-[18px] font-bold">Change from month {month - 1}</div>
              <div className="text-[16px] text-mute">Coded ids rotate monthly, so the diff compares released counts per village and cause.</div>
              <table className="tbl mt-3">
                <thead><tr><th>Village</th><th>Cause</th><th>Before</th><th>After</th><th>Change</th></tr></thead>
                <tbody>
                  {e.diff.map((d, k) => {
                    const ch = d.after - d.before;
                    return (
                      <tr key={k}>
                        <td className="mono">{d.village}</td><td>{CAUSE_LABEL[d.cause as keyof typeof CAUSE_LABEL] ?? d.cause}</td>
                        <td className="mono">{d.before || <span className="text-mute">held/none</span>}</td>
                        <td className="mono">{d.after || <span className="text-mute">held/none</span>}</td>
                        <td className={`mono font-bold ${ch > 0 ? 'text-ember' : 'text-green'}`}>{ch > 0 ? '+' : ''}{ch}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
