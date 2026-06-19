/**
 * Workday timing constants used to compute late/early minutes on attendance punches.
 *
 * NOTE: these are intentionally constants for now. They will be moved to a
 * runtime-configurable source (DB, env var, or per-department override) later —
 * keep callers reading from this module so the swap is a one-file change.
 */
export const WORK_DAY_START = "08:00:00";
export const WORK_DAY_END = "17:30:00";
