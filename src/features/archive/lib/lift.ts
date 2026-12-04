export type LiftRect = { x: number; y: number; width: number; height: number };

/**
 * The frame currently being picked up off the sheet: the index tapped, and the
 * rectangle the photograph occupied at the instant of the tap (window coordinates).
 * The gallery writes it just before navigating; the viewer reads it synchronously
 * during its first render, so the picture can start exactly where the thumb landed.
 * A module value rather than state because it must be readable before the
 * navigation commit and is consumed exactly once.
 */
let pendingIndex: number | null = null;
let pendingRect: LiftRect | null = null;

export const setLift = (index: number, rect: LiftRect): void => {
  pendingIndex = index;
  pendingRect = rect;
};

export const takeLift = (): { index: number | null; rect: LiftRect | null } => {
  const result = { index: pendingIndex, rect: pendingRect };
  pendingIndex = null;
  pendingRect = null;
  return result;
};
