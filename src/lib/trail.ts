// Where a reader is in the step-by-step screens: every step seen, in order, so
// that Back goes the way they came even after they start another rakah.
export type Trail = number[];

export const START: Trail = [0];

// A phone that locked itself in the middle of a prayer opens where it was. The
// next prayer starts from the beginning.
const RESUME_WITHIN = 30 * 60 * 1000;

export interface SavedTrail {
  trail: Trail;
  at: number;
}

export const stepOf = (trail: Trail) => trail[trail.length - 1];

// Every step back to an earlier one was the start of another rakah.
export const rakahOf = (trail: Trail) => 1 + trail.filter((step, i) => i > 0 && step < trail[i - 1]).length;

export function resume(saved: SavedTrail | null | undefined, now: number, total: number): Trail {
  if (!saved || !Array.isArray(saved.trail) || !(now - saved.at < RESUME_WITHIN)) return START;
  const sound = saved.trail.length > 0 && saved.trail.every((step) => Number.isInteger(step) && step >= 0 && step < total);
  return sound ? saved.trail : START;
}
