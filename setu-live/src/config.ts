// App-wide configuration. Change SEED or SCALE here (or in the settings popover).

export const DEFAULT_SEED = 159;

/** Number of synthetic accounts. 60,000 by default, 10,000 for slow machines. */
export const SCALES = [60_000, 10_000] as const;
export type Scale = (typeof SCALES)[number];
export const DEFAULT_SCALE: Scale = 60_000;

/** Months of observed history before Setu goes live. */
export const HISTORY_MONTHS = 24;
/** Months simulated after go-live (month 25 onward). */
export const LIVE_MONTHS = 18;
export const TOTAL_MONTHS = HISTORY_MONTHS + LIVE_MONTHS;

// TODO(team): confirm the pilot length before the finals.
// One older slide said 6 months; the plan says 18. The app uses this value everywhere.
export const pilotMonths = 18;

/** Default agent visit capacity per month. */
export const DEFAULT_CAPACITY = 25;
/** k for small-cell suppression in the privacy gate. */
export const DEFAULT_K = 10;
/** Agent bonus per account brought into use (₹). */
export const DEFAULT_BONUS = 100;
