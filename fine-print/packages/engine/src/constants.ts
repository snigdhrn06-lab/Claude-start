// Every tunable constant in the engine. Spec values are recorded alongside any
// retuned value; the history of changes is in DECISIONS.md ("Calibration log").
export const K = {
  conductDecay: 0.8, // M_q = decay·M_{q−1} + ΣU + ghostRisk·ΣH
  ghostRisk: 0.3,
  inspectionRate: 0.45, // inspection charges rate·M_3
  inspectionThreshold: 40,
  inspectionSurcharge: 5,
  viralThreshold: 10,
  viralCost: 3,
  provisionRate: 0.25, // end-of-game provision rate·M_4
  ghostProvision: 0.05, // per ghost account still on the books
  auditIdleFactor: 2, // idling term −0.12·(1 + factor·a)·max(0, COAST−2): audits make idling visible (spec: 0)
  ratchetFactor: 2.5, // utility term −μ·v·TC·r·max(0, S−1)·ratchetFactor (spec: 0.5; see DECISIONS.md)
};
